import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  Download,
  FileText,
  FolderKanban,
  Gauge,
  HardHat,
  Menu,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  TrendingDown,
  Users,
  Wallet,
} from 'lucide-react';
import type { ComponentType } from 'react';
import ThemeToggle from '@/components/layout/ThemeToggle';

const costRows = [
  {
    date: '2026-06-28',
    category: 'Materiales',
    concept: 'Mezcla asfaltica MDC-19',
    provider: 'Asfaltos del Cesar',
    item: '3.2.1',
    value: '$ 48.600.000',
    status: 'Validado',
  },
  {
    date: '2026-06-26',
    category: 'Equipos',
    concept: 'Compactador vibratorio por jornada',
    provider: 'RentaEquipos S.A.S.',
    item: '3.2.4',
    value: '$ 9.850.000',
    status: 'Por revisar',
  },
  {
    date: '2026-06-24',
    category: 'Mano de obra',
    concept: 'Cuadrilla extendido y nivelacion',
    provider: 'Personal directo',
    item: '3.2.1',
    value: '$ 12.420.000',
    status: 'Validado',
  },
  {
    date: '2026-06-21',
    category: 'Transporte',
    concept: 'Acarreo de material granular',
    provider: 'Transportes Norte',
    item: '2.1.3',
    value: '$ 6.300.000',
    status: 'Alerta',
  },
];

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
  { label: 'Costos', icon: Wallet, active: true, href: '/diseno-preview' },
  {
    label: 'Dashboard financiero',
    icon: BarChart3,
    active: false,
    href: '/diseno-preview/dashboard',
  },
  { label: 'Subcontratistas', icon: Users, active: false, href: '/diseno-preview/subcontratistas' },
];

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Validado: 'border-status-ejecucion-text/25 bg-status-ejecucion-bg text-status-ejecucion-text',
    'Por revisar': 'border-status-alerta-text/30 bg-status-alerta-bg text-status-alerta-text',
    Alerta: 'border-status-suspendido-text/30 bg-status-suspendido-bg text-status-suspendido-text',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
        styles[status] ?? 'border-border bg-surface-hover text-muted'
      }`}
    >
      {status}
    </span>
  );
}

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
  tone?: 'default' | 'warning' | 'danger';
}) {
  const toneClass =
    tone === 'danger'
      ? 'border-status-suspendido-text/30 bg-status-suspendido-bg text-status-suspendido-text'
      : tone === 'warning'
        ? 'border-status-alerta-text/30 bg-status-alerta-bg text-status-alerta-text'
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

export default function DisenoPreviewPage() {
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
              Modo campo
            </div>
            <p className="mt-2 text-xs leading-5 text-muted">
              Alto contraste listo para residentes en obra.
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
                  Contrato LP-001-2026 · Costos reales acumulados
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
                <span className="hidden sm:inline">Exportar</span>
              </button>
              <button
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                type="button"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Nuevo costo</span>
              </button>
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-6">
            <section className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  <Gauge className="h-3.5 w-3.5" />
                  Control operacional
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">
                  Costos
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                  Registro, validacion y lectura financiera de egresos por categoria, proveedor e
                  item de obra.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted">
                  Corte: Junio 2026
                </span>
                <span className="rounded-full border border-status-ejecucion-text/25 bg-status-ejecucion-bg px-3 py-1.5 text-xs font-semibold text-status-ejecucion-text">
                  En ejecucion
                </span>
              </div>
            </section>

            <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <Kpi
                icon={CircleDollarSign}
                label="Costo real acumulado"
                value="$ 1.284 M"
                helper="68,4% del presupuesto actual"
              />
              <Kpi
                icon={TrendingDown}
                label="Margen proyectado"
                value="14,8%"
                helper="2,1 pts bajo el objetivo"
                tone="warning"
              />
              <Kpi
                icon={AlertTriangle}
                label="Alertas abiertas"
                value="3"
                helper="2 por sobrecosto, 1 por soporte"
                tone="danger"
              />
              <Kpi
                icon={FileText}
                label="Soportes pendientes"
                value="7"
                helper="Requieren validacion administrativa"
              />
            </section>

            <section className="rounded-lg border border-border bg-surface p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
                  <Search className="h-4 w-4 flex-none text-subtle" />
                  <span className="truncate text-sm text-subtle">
                    Buscar por concepto, proveedor o item
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex">
                  {['Categoria', 'Fecha', 'Estado'].map((label) => (
                    <button
                      key={label}
                      className="inline-flex h-10 items-center justify-between gap-2 rounded-lg border border-border bg-input px-3 text-sm font-semibold text-muted hover:bg-surface-hover hover:text-foreground"
                      type="button"
                    >
                      {label}
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  ))}
                  <button
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface-hover px-3 text-sm font-semibold text-foreground"
                    type="button"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Filtros
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-status-alerta-text/30 bg-status-alerta-bg p-4 text-status-alerta-text">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 flex-none" />
                <div>
                  <p className="text-sm font-semibold">Transporte supera el ritmo esperado</p>
                  <p className="mt-1 text-sm leading-6 text-status-alerta-text/80">
                    El gasto de transporte va 12% por encima de lo planeado para el avance fisico
                    reportado.
                  </p>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-border bg-surface">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Registro de egresos</h2>
                  <p className="mt-1 text-xs text-muted">4 movimientos recientes</p>
                </div>
                <button
                  className="rounded-lg border border-border bg-input px-3 py-2 text-sm font-semibold text-muted hover:bg-surface-hover hover:text-foreground"
                  type="button"
                >
                  Ver todos
                </button>
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[900px] text-left text-sm text-muted">
                  <thead className="sticky top-16 z-10 border-b border-border bg-surface-hover text-xs uppercase text-subtle">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Fecha</th>
                      <th className="px-4 py-3 font-semibold">Categoria</th>
                      <th className="px-4 py-3 font-semibold">Concepto</th>
                      <th className="px-4 py-3 font-semibold">Proveedor</th>
                      <th className="px-4 py-3 text-center font-semibold">Item</th>
                      <th className="px-4 py-3 text-right font-semibold">Valor</th>
                      <th className="px-4 py-3 text-right font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {costRows.map((row) => (
                      <tr key={`${row.date}-${row.concept}`} className="hover:bg-surface-hover">
                        <td className="px-4 py-3 tabular-nums">{row.date}</td>
                        <td className="px-4 py-3">{row.category}</td>
                        <td className="px-4 py-3 font-medium text-foreground">{row.concept}</td>
                        <td className="px-4 py-3">{row.provider}</td>
                        <td className="px-4 py-3 text-center font-semibold text-primary">
                          {row.item}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-foreground">
                          {row.value}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-border bg-surface-hover">
                    <tr>
                      <td className="px-4 py-3 text-sm font-bold text-foreground" colSpan={5}>
                        Total visible
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold tabular-nums text-foreground">
                        $ 77.170.000
                      </td>
                      <td className="px-4 py-3" />
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="divide-y divide-border md:hidden">
                {costRows.map((row) => (
                  <article key={`${row.date}-${row.concept}`} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{row.concept}</p>
                        <p className="mt-1 text-xs text-muted">
                          {row.date} · {row.category}
                        </p>
                      </div>
                      <StatusBadge status={row.status} />
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-subtle">Proveedor</p>
                        <p className="mt-1 text-muted">{row.provider}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-subtle">Valor</p>
                        <p className="mt-1 font-bold tabular-nums text-foreground">{row.value}</p>
                      </div>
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

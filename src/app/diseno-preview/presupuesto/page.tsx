import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  ChevronDown,
  Download,
  FileText,
  FolderKanban,
  Gauge,
  HardHat,
  ListChecks,
  Menu,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type { ComponentType } from 'react';
import ThemeToggle from '@/components/layout/ThemeToggle';

const budgetRows = [
  {
    chapter: 'Capitulo 1 · Preliminares',
    code: '1.1.1',
    description: 'Localizacion y replanteo topografico',
    unit: 'km',
    quantity: '2,40',
    unitValue: '$ 3.850.000',
    total: '$ 9.240.000',
    weight: '0,7%',
    status: 'Completo',
  },
  {
    chapter: 'Capitulo 2 · Movimiento de tierras',
    code: '2.1.3',
    description: 'Excavacion mecanica en material comun',
    unit: 'm3',
    quantity: '1.860,00',
    unitValue: '$ 42.500',
    total: '$ 79.050.000',
    weight: '6,1%',
    status: 'Revisar',
  },
  {
    chapter: 'Capitulo 3 · Pavimento',
    code: '3.2.1',
    description: 'Suministro e instalacion de mezcla asfaltica MDC-19',
    unit: 'm3',
    quantity: '940,00',
    unitValue: '$ 486.000',
    total: '$ 456.840.000',
    weight: '35,6%',
    status: 'Completo',
  },
  {
    chapter: 'Capitulo 3 · Pavimento',
    code: '3.2.4',
    description: 'Compactacion con vibrocompactador autopropulsado',
    unit: 'm2',
    quantity: '8.420,00',
    unitValue: '$ 12.800',
    total: '$ 107.776.000',
    weight: '8,4%',
    status: 'Alerta',
  },
];

const navItems = [
  { label: 'Mis contratos', icon: FolderKanban, active: false, href: '/diseno-preview/contratos' },
  { label: 'Configuracion', icon: Settings, active: false, href: '/diseno-preview/configuracion' },
  { label: 'Presupuesto', icon: FileText, active: true, href: '/diseno-preview/presupuesto' },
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
    active: false,
    href: '/diseno-preview/dashboard',
  },
  { label: 'Subcontratistas', icon: Users, active: false, href: '/diseno-preview/subcontratistas' },
];

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Completo: 'border-status-ejecucion-text/25 bg-status-ejecucion-bg text-status-ejecucion-text',
    Revisar: 'border-status-alerta-text/30 bg-status-alerta-bg text-status-alerta-text',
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

export default function PresupuestoPreviewPage() {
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
              El mismo patron baja a tarjetas cuando hay poco ancho.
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
                  Contrato LP-001-2026 · Presupuesto contractual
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
                <span className="hidden sm:inline">Nuevo item</span>
              </button>
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-6">
            <section className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  <Gauge className="h-3.5 w-3.5" />
                  Base contractual
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">
                  Presupuesto
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                  Capítulos, items, cantidades y pesos porcentuales con lectura rapida de
                  desviaciones.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted">
                  Version: Inicial
                </span>
                <span className="rounded-full border border-status-ejecucion-text/25 bg-status-ejecucion-bg px-3 py-1.5 text-xs font-semibold text-status-ejecucion-text">
                  64 items cargados
                </span>
              </div>
            </section>

            <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <Kpi
                icon={Wallet}
                label="Presupuesto actual"
                value="$ 1.284 M"
                helper="VTP calculado desde items"
              />
              <Kpi
                icon={TrendingUp}
                label="Peso programado"
                value="76,2%"
                helper="Items con cronograma asociado"
              />
              <Kpi
                icon={AlertTriangle}
                label="Desviaciones"
                value="2"
                helper="Cantidades por revisar"
                tone="warning"
              />
              <Kpi
                icon={ListChecks}
                label="Capitulos"
                value="8"
                helper="3 concentran el 74% del valor"
              />
            </section>

            <section className="rounded-lg border border-border bg-surface p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
                  <Search className="h-4 w-4 flex-none text-subtle" />
                  <span className="truncate text-sm text-subtle">
                    Buscar por codigo, descripcion o capitulo
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex">
                  {['Capitulo', 'Unidad', 'Estado'].map((label) => (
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
                    Vista
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-status-suspendido-text/30 bg-status-suspendido-bg p-4 text-status-suspendido-text">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 flex-none" />
                <div>
                  <p className="text-sm font-semibold">Compactacion excede la referencia</p>
                  <p className="mt-1 text-sm leading-6 text-status-suspendido-text/80">
                    El item 3.2.4 tiene un valor unitario 18% mayor al promedio historico del
                    contrato.
                  </p>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-border bg-surface">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Items de presupuesto</h2>
                  <p className="mt-1 text-xs text-muted">Vista agrupada por capitulo</p>
                </div>
                <button
                  className="rounded-lg border border-border bg-input px-3 py-2 text-sm font-semibold text-muted hover:bg-surface-hover hover:text-foreground"
                  type="button"
                >
                  Agrupar
                </button>
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[980px] text-left text-sm text-muted">
                  <thead className="sticky top-16 z-10 border-b border-border bg-surface-hover text-xs uppercase text-subtle">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Capitulo</th>
                      <th className="px-4 py-3 font-semibold">Codigo</th>
                      <th className="px-4 py-3 font-semibold">Descripcion</th>
                      <th className="px-4 py-3 text-center font-semibold">Unidad</th>
                      <th className="px-4 py-3 text-right font-semibold">Cantidad</th>
                      <th className="px-4 py-3 text-right font-semibold">Unitario</th>
                      <th className="px-4 py-3 text-right font-semibold">Total</th>
                      <th className="px-4 py-3 text-right font-semibold">Peso</th>
                      <th className="px-4 py-3 text-right font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {budgetRows.map((row) => (
                      <tr key={row.code} className="hover:bg-surface-hover">
                        <td className="px-4 py-3 text-xs text-subtle">{row.chapter}</td>
                        <td className="px-4 py-3 font-semibold text-primary">{row.code}</td>
                        <td className="px-4 py-3 font-medium text-foreground">{row.description}</td>
                        <td className="px-4 py-3 text-center">{row.unit}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{row.quantity}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{row.unitValue}</td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-foreground">
                          {row.total}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-primary">
                          {row.weight}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-border bg-surface-hover">
                    <tr>
                      <td className="px-4 py-3 text-sm font-bold text-foreground" colSpan={6}>
                        Total visible
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold tabular-nums text-foreground">
                        $ 652.906.000
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold tabular-nums text-primary">
                        50,8%
                      </td>
                      <td className="px-4 py-3" />
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="divide-y divide-border md:hidden">
                {budgetRows.map((row) => (
                  <article key={row.code} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-primary">{row.code}</p>
                        <p className="mt-1 text-sm font-semibold text-foreground">
                          {row.description}
                        </p>
                        <p className="mt-1 text-xs text-muted">{row.chapter}</p>
                      </div>
                      <StatusBadge status={row.status} />
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-subtle">Cantidad</p>
                        <p className="mt-1 tabular-nums text-muted">{row.quantity}</p>
                      </div>
                      <div>
                        <p className="text-xs text-subtle">Peso</p>
                        <p className="mt-1 font-semibold tabular-nums text-primary">{row.weight}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-subtle">Total</p>
                        <p className="mt-1 font-bold tabular-nums text-foreground">{row.total}</p>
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

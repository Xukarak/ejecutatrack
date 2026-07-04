import {
  BarChart3,
  CalendarDays,
  FileText,
  FolderKanban,
  Gauge,
  HardHat,
  Menu,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import ThemeToggle from '@/components/layout/ThemeToggle';

/**
 * Componentes compartidos del laboratorio de diseño (/diseno-preview).
 * Solo maquetas: datos estáticos, sin conexión a Supabase.
 */

export const LAB_NAV = [
  { label: 'Mis contratos', icon: FolderKanban, href: '/diseno-preview/contratos' },
  { label: 'Configuracion', icon: Settings, href: '/diseno-preview/configuracion' },
  { label: 'Presupuesto', icon: FileText, href: '/diseno-preview/presupuesto' },
  { label: 'Programacion', icon: CalendarDays, href: '/diseno-preview/programacion' },
  { label: 'Costos', icon: Wallet, href: '/diseno-preview' },
  { label: 'Subcontratistas', icon: Users, href: '/diseno-preview/subcontratistas' },
  { label: 'Dashboard financiero', icon: BarChart3, href: '/diseno-preview/dashboard' },
] as const;

export function PreviewShell({
  active,
  headerTitle = 'Adecuaciones Alcaldia de Curumani',
  headerSubtitle,
  actions,
  sideNote = 'Alto contraste listo para residentes en obra.',
  children,
}: {
  active: string;
  headerTitle?: string;
  headerSubtitle: string;
  actions?: ReactNode;
  sideNote?: string;
  children: ReactNode;
}) {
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
            {LAB_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = item.label === active;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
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
            <p className="mt-2 text-xs leading-5 text-muted">{sideNote}</p>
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
                <p className="truncate text-sm font-semibold text-foreground">{headerTitle}</p>
                <p className="hidden text-xs text-muted sm:block">{headerSubtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              {actions}
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-6">
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

export function PageIntro({
  chip,
  title,
  description,
  meta,
}: {
  chip: string;
  title: string;
  description: string;
  meta?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <Gauge className="h-3.5 w-3.5" />
          {chip}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>
      </div>
      {meta && <div className="flex flex-wrap gap-2">{meta}</div>}
    </section>
  );
}

export type BadgeTone = 'ok' | 'warn' | 'danger' | 'info' | 'neutral';

const BADGE_TONES: Record<BadgeTone, string> = {
  ok: 'border-status-ejecucion-text/25 bg-status-ejecucion-bg text-status-ejecucion-text',
  warn: 'border-status-alerta-text/30 bg-status-alerta-bg text-status-alerta-text',
  danger: 'border-status-suspendido-text/30 bg-status-suspendido-bg text-status-suspendido-text',
  info: 'border-status-liquidado-text/30 bg-status-liquidado-bg text-status-liquidado-text',
  neutral: 'border-border bg-surface-hover text-muted',
};

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function Chip({ children, tone }: { children: ReactNode; tone?: BadgeTone }) {
  return (
    <span
      className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
        tone ? BADGE_TONES[tone] : 'border-border bg-surface text-muted'
      }`}
    >
      {children}
    </span>
  );
}

export function Kpi({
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

export function Callout({
  tone,
  title,
  children,
  icon: Icon,
}: {
  tone: 'warn' | 'danger' | 'ok';
  title: string;
  children: ReactNode;
  icon: ComponentType<{ className?: string }>;
}) {
  const toneClass =
    tone === 'danger'
      ? 'border-status-suspendido-text/30 bg-status-suspendido-bg text-status-suspendido-text'
      : tone === 'warn'
        ? 'border-status-alerta-text/30 bg-status-alerta-bg text-status-alerta-text'
        : 'border-status-ejecucion-text/25 bg-status-ejecucion-bg text-status-ejecucion-text';

  return (
    <section className={`rounded-lg border p-4 ${toneClass}`}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 flex-none" />
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-1 text-sm leading-6 opacity-80">{children}</p>
        </div>
      </div>
    </section>
  );
}

export function Card({
  title,
  subtitle,
  action,
  children,
  padded = false,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  padded?: boolean;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className={padded ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

export function GhostButton({ children }: { children: ReactNode }) {
  return (
    <button
      className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-muted hover:bg-surface-hover hover:text-foreground"
      type="button"
    >
      {children}
    </button>
  );
}

export function PrimaryButton({ children }: { children: ReactNode }) {
  return (
    <button
      className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
      type="button"
    >
      {children}
    </button>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return <p className="mb-1.5 text-xs font-medium text-muted">{children}</p>;
}

export function FakeInput({ value, subtle = false }: { value: string; subtle?: boolean }) {
  return (
    <div
      className={`flex h-10 items-center rounded-lg border border-border bg-input px-3 text-sm ${
        subtle ? 'text-subtle' : 'text-foreground'
      }`}
    >
      {value}
    </div>
  );
}

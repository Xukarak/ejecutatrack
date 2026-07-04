import { Gauge } from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';

/**
 * Componentes de UI compartidos de EjecutaTrack (sistema de diseño v2, fusionado
 * desde el laboratorio /diseno-preview). Presentacionales y sin hooks: sirven en
 * Server Components y en componentes de cliente. Todo con tokens semánticos —
 * funcionan en los 3 temas (Oscuro / Claro / Campo).
 */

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

export function PageIntro({
  chip,
  title,
  description,
  meta,
  icon: Icon = Gauge,
}: {
  chip: string;
  title: string;
  description: string;
  meta?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
}) {
  return (
    <section className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <Icon className="h-3.5 w-3.5" />
          {chip}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>
      </div>
      {meta && <div className="flex flex-wrap gap-2">{meta}</div>}
    </section>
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
    <section className="min-w-0 rounded-lg border border-border bg-surface p-4">
      {/* Etiqueta e ícono en la fila superior; el valor va debajo a ancho completo para
          que montos largos ($ 45.000.000) nunca empujen el ícono fuera de la tarjeta. */}
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-xs font-semibold uppercase text-subtle">{label}</p>
        <div className={`flex-none rounded-lg border p-2 ${toneClass}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 break-words text-xl font-bold tabular-nums tracking-tight text-foreground xl:text-2xl">
        {value}
      </p>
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

export function SectionCard({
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

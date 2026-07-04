import { CalendarCheck, ClipboardList, Save, TrendingDown, TrendingUp } from 'lucide-react';
import { Callout, Card, Chip, Kpi, PageIntro, PreviewShell, PrimaryButton } from '../ui';

const items = [
  {
    code: '2.1.3',
    desc: 'Excavacion mecanica',
    unit: 'm3',
    contracted: '1.860',
    months: ['320', '480', '520', '540'],
  },
  {
    code: '3.2.1',
    desc: 'Mezcla asfaltica MDC-19',
    unit: 'm3',
    contracted: '940',
    months: ['—', '180', '360', '400'],
  },
  {
    code: '3.2.4',
    desc: 'Compactacion',
    unit: 'm2',
    contracted: '8.420',
    months: ['—', '1.900', '3.100', '3.420'],
  },
];

const avanceRows = [
  { code: '2.1.3', executed: '1.240', contracted: '1.860', pct: 66.7, over: false },
  { code: '3.2.1', executed: '410', contracted: '940', pct: 43.6, over: false },
  { code: '3.2.4', executed: '9.100', contracted: '8.420', pct: 108.1, over: true },
];

export default function ProgramacionPreviewPage() {
  return (
    <PreviewShell
      active="Programacion"
      headerSubtitle="Contrato LP-001-2026 · Programacion y avance fisico"
      actions={
        <PrimaryButton>
          <Save className="h-4 w-4" />
          <span className="hidden sm:inline">Guardar programacion</span>
        </PrimaryButton>
      }
      sideNote="La grilla mensual alimenta la Curva S y la comparacion planeado vs. real."
    >
      <PageIntro
        chip="Cronograma y campo"
        title="Programacion y avance"
        description="Distribucion mensual planeada, reporte de campo y desviacion de cronograma en un solo modulo."
        meta={
          <>
            <Chip>Jun - Sep 2026</Chip>
            <Chip tone="warn">Desviacion: -6,0 pts</Chip>
          </>
        }
      />

      <div className="flex gap-2 border-b border-border pb-3 text-sm font-semibold">
        <span className="rounded-full bg-primary/10 px-4 py-1.5 text-primary">Planeado</span>
        <span className="rounded-full px-4 py-1.5 text-muted">Avance real</span>
        <span className="rounded-full px-4 py-1.5 text-muted">Comparacion</span>
      </div>

      <Card title="Distribucion mensual planeada" subtitle="Cantidad por item y periodo">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm text-muted">
            <thead className="border-b border-border bg-surface-hover text-xs uppercase text-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Codigo</th>
                <th className="px-4 py-3 font-semibold">Item</th>
                <th className="px-4 py-3 text-right font-semibold">Contratada</th>
                {['Jun', 'Jul', 'Ago', 'Sep'].map((m) => (
                  <th key={m} className="px-4 py-3 text-center font-semibold">
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((it) => (
                <tr key={it.code} className="hover:bg-surface-hover">
                  <td className="px-4 py-3 font-semibold text-primary">{it.code}</td>
                  <td className="px-4 py-3 font-medium text-foreground">
                    {it.desc} <span className="text-xs text-subtle">({it.unit})</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{it.contracted}</td>
                  {it.months.map((v, i) => (
                    <td key={i} className="px-2 py-2 text-center">
                      <span className="inline-flex h-9 w-20 items-center justify-center rounded-lg border border-border bg-input tabular-nums text-foreground">
                        {v}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <section className="grid gap-3 md:grid-cols-3">
        <Kpi
          icon={CalendarCheck}
          label="Avance programado"
          value="68,0%"
          helper="A la fecha del corte"
        />
        <Kpi
          icon={ClipboardList}
          label="Avance fisico real"
          value="62,0%"
          helper="Reportes de campo"
          tone="warning"
        />
        <Kpi
          icon={TrendingDown}
          label="Desviacion"
          value="-6,0 pts"
          helper="Atraso frente al plan"
          tone="danger"
        />
      </section>

      <Card title="Avance acumulado por item" subtitle="Reporte de campo consolidado">
        <table className="w-full text-left text-sm text-muted">
          <thead className="border-b border-border bg-surface-hover text-xs uppercase text-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Codigo</th>
              <th className="px-4 py-3 text-right font-semibold">Ejecutada</th>
              <th className="px-4 py-3 text-right font-semibold">Contratada</th>
              <th className="px-4 py-3 text-right font-semibold">Avance</th>
              <th className="px-4 py-3 font-semibold">Progreso</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {avanceRows.map((r) => (
              <tr key={r.code} className="hover:bg-surface-hover">
                <td className="px-4 py-3 font-semibold text-primary">{r.code}</td>
                <td className="px-4 py-3 text-right tabular-nums text-foreground">{r.executed}</td>
                <td className="px-4 py-3 text-right tabular-nums">{r.contracted}</td>
                <td
                  className={`px-4 py-3 text-right font-semibold tabular-nums ${
                    r.over ? 'text-status-alerta-text' : 'text-foreground'
                  }`}
                >
                  {r.pct.toFixed(1)}%{r.over && ' · mayor cant.'}
                </td>
                <td className="px-4 py-3">
                  <div className="h-2 w-40 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className={`h-full rounded-full ${r.over ? 'bg-status-alerta-text' : 'bg-primary'}`}
                      style={{ width: `${Math.min(r.pct, 100)}%` }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Callout tone="warn" title="La obra va 6 puntos por debajo del plan" icon={TrendingUp}>
        El avance programado a la fecha es 68,0% y el real certificado 62,0%. El item 3.2.1
        concentra el atraso; la compactacion (3.2.4) ya supera la cantidad contratada.
      </Callout>
    </PreviewShell>
  );
}

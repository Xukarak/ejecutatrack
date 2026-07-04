import { Info, Pencil, Plus, ShieldCheck, Trash2, TriangleAlert, Users } from 'lucide-react';
import {
  Badge,
  Callout,
  Card,
  Chip,
  GhostButton,
  Kpi,
  PageIntro,
  PreviewShell,
  PrimaryButton,
  type BadgeTone,
} from '../ui';

const subs = [
  { name: 'Maestro Pedro Ramirez', doc: '79.123.456', esp: 'Estructuras', tel: '300 123 4567' },
  {
    name: 'Aceros del Norte S.A.S.',
    doc: '901.442.118',
    esp: 'Acero de refuerzo',
    tel: '605 344 2210',
  },
];

const cuts = [
  {
    sub: 'Maestro Pedro Ramirez',
    item: '2.1.3 — Excavacion mecanica',
    date: '2026-06-28',
    qty: '320,00',
    value: '$ 13.600.000',
    ssv: true,
    status: 'Aprobado',
    tone: 'info' as BadgeTone,
    over: false,
  },
  {
    sub: 'Aceros del Norte S.A.S.',
    item: '3.1.2 — Acero figurado 60000 psi',
    date: '2026-06-25',
    qty: '8.400,00',
    value: '$ 47.900.000',
    ssv: false,
    status: 'Pendiente',
    tone: 'neutral' as BadgeTone,
    over: true,
  },
  {
    sub: 'Maestro Pedro Ramirez',
    item: '2.1.3 — Excavacion mecanica',
    date: '2026-05-30',
    qty: '410,00',
    value: '$ 17.400.000',
    ssv: true,
    status: 'Pagado',
    tone: 'ok' as BadgeTone,
    over: false,
  },
];

export default function SubcontratistasPreviewPage() {
  return (
    <PreviewShell
      active="Subcontratistas"
      headerSubtitle="Contrato LP-001-2026 · Subcontratistas y cortes de cobro"
      actions={
        <PrimaryButton>
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Nuevo corte</span>
        </PrimaryButton>
      }
      sideNote="Los cortes se auditan contra el avance real y la seguridad social."
    >
      <PageIntro
        chip="Control de pagos"
        title="Subcontratistas"
        description="Fichas, actas de cobro parcial, verificacion de seguridad social y alertas de sobre-cobro."
        meta={
          <>
            <Chip>2 subcontratistas</Chip>
            <Chip tone="warn">1 corte con sobre-cobro</Chip>
          </>
        }
      />

      <section className="grid gap-3 md:grid-cols-3">
        <Kpi icon={Users} label="Cortes del mes" value="3" helper="1 pendiente de aprobacion" />
        <Kpi
          icon={ShieldCheck}
          label="Seguridad social"
          value="2 / 3"
          helper="Cortes con planilla verificada"
          tone="warning"
        />
        <Kpi
          icon={TriangleAlert}
          label="Sobre-cobros detectados"
          value="1"
          helper="Cobra mas que el avance real"
          tone="danger"
        />
      </section>

      <Callout tone="ok" title="Regla activa: un item, un subcontratista" icon={Info}>
        Cada item de obra solo puede asignarse a un subcontratista. El formulario de corte oculta
        los items ya tomados por otro.
      </Callout>

      <Card
        title="Subcontratistas"
        subtitle="Fichas registradas en el contrato"
        action={
          <GhostButton>
            <Plus className="h-4 w-4" />
            Nuevo subcontratista
          </GhostButton>
        }
      >
        <table className="w-full text-left text-sm text-muted">
          <thead className="border-b border-border bg-surface-hover text-xs uppercase text-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Documento</th>
              <th className="px-4 py-3 font-semibold">Especialidad</th>
              <th className="px-4 py-3 font-semibold">Telefono</th>
              <th className="px-4 py-3 text-right font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {subs.map((s) => (
              <tr key={s.doc} className="hover:bg-surface-hover">
                <td className="px-4 py-3 font-medium text-foreground">{s.name}</td>
                <td className="px-4 py-3 tabular-nums">{s.doc}</td>
                <td className="px-4 py-3">{s.esp}</td>
                <td className="px-4 py-3 tabular-nums">{s.tel}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      className="rounded-lg border border-border bg-input p-2 text-muted hover:text-foreground"
                      title="Modificar"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      className="rounded-lg border border-status-suspendido-text/20 bg-status-suspendido-bg p-2 text-status-suspendido-text"
                      title="Eliminar"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="Cortes de cobro" subtitle="Actas parciales auditadas contra avance real">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm text-muted">
            <thead className="border-b border-border bg-surface-hover text-xs uppercase text-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Subcontratista</th>
                <th className="px-4 py-3 font-semibold">Item</th>
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 text-right font-semibold">Cantidad</th>
                <th className="px-4 py-3 text-right font-semibold">Valor</th>
                <th className="px-4 py-3 text-center font-semibold">S.S.</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cuts.map((c, i) => (
                <tr key={i} className="hover:bg-surface-hover">
                  <td className="px-4 py-3 font-medium text-foreground">{c.sub}</td>
                  <td className="px-4 py-3 text-xs">{c.item}</td>
                  <td className="px-4 py-3 tabular-nums">{c.date}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.qty}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-foreground">
                    {c.value}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {c.ssv ? (
                      <ShieldCheck className="mx-auto h-4 w-4 text-status-ejecucion-text" />
                    ) : (
                      <TriangleAlert className="mx-auto h-4 w-4 text-status-alerta-text" />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <Badge tone={c.tone}>{c.status}</Badge>
                      {c.over && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-status-alerta-text">
                          <TriangleAlert className="h-3 w-3" />
                          Sobre-cobro vs. avance
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        className="rounded-lg border border-border bg-input p-2 text-muted hover:text-foreground"
                        title="Modificar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        className="rounded-lg border border-status-suspendido-text/20 bg-status-suspendido-bg p-2 text-status-suspendido-text"
                        title="Eliminar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PreviewShell>
  );
}

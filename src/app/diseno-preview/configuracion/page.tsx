import { Info, Pencil, Plus, Save, Trash2, UserPlus } from 'lucide-react';
import {
  Badge,
  Callout,
  Card,
  Chip,
  FakeInput,
  FieldLabel,
  GhostButton,
  PageIntro,
  PreviewShell,
  PrimaryButton,
  type BadgeTone,
} from '../ui';

const deducciones = [
  { name: 'Retencion en la fuente', pct: '2,50%', base: 'Valor ejecutado' },
  { name: 'Retencion de ICA', pct: '0,70%', base: 'Valor ejecutado' },
  { name: 'Estampilla Pro-Cultura', pct: '1,00%', base: 'Valor ejecutado' },
  { name: 'Estampilla Pro-Desarrollo', pct: '2,00%', base: 'Valor ejecutado' },
];

const miembros = [
  { name: 'Gustavo Castro', email: 'g.castro@suruc.co', rol: 'Director', tone: 'ok' as BadgeTone },
  { name: 'Laura Mendez', email: 'l.mendez@suruc.co', rol: 'Residente', tone: 'info' as BadgeTone },
  {
    name: 'Interventoria Delta',
    email: 'control@delta.co',
    rol: 'Interventor',
    tone: 'neutral' as BadgeTone,
  },
];

export default function ConfiguracionPreviewPage() {
  return (
    <PreviewShell
      active="Configuracion"
      headerSubtitle="Contrato LP-001-2026 · Configuracion tributaria y equipo"
      actions={
        <PrimaryButton>
          <Save className="h-4 w-4" />
          <span className="hidden sm:inline">Guardar cambios</span>
        </PrimaryButton>
      }
      sideNote="AIU, IVA y deducciones definen la utilidad neta estimada."
    >
      <PageIntro
        chip="Parametros del contrato"
        title="Configuracion"
        description="Estructura AIU, IVA sobre utilidad, lista de deducciones y colaboradores con su rol."
        meta={
          <>
            <Chip>IVA: 19% sobre utilidad</Chip>
            <Chip tone="ok">4 deducciones activas</Chip>
          </>
        }
      />

      <Callout tone="ok" title="El IVA se calcula sobre la Utilidad del AIU" icon={Info}>
        Base imponible = Valor ejecutado x %Utilidad. Los porcentajes se editan por contrato y
        alimentan directamente el dashboard financiero.
      </Callout>

      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <Card title="AIU e IVA" subtitle="Porcentajes estructurales del contrato" padded>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>Administracion (%)</FieldLabel>
              <FakeInput value="5,00" />
            </div>
            <div>
              <FieldLabel>Imprevistos (%)</FieldLabel>
              <FakeInput value="3,00" />
            </div>
            <div>
              <FieldLabel>Utilidad (%)</FieldLabel>
              <FakeInput value="5,00" />
            </div>
            <div>
              <FieldLabel>IVA sobre utilidad (%)</FieldLabel>
              <FakeInput value="19,00" />
            </div>
          </div>
          <div className="mt-4 rounded-lg border border-border bg-input p-3 text-xs leading-5 text-muted">
            Utilidad AIU estimada al corte:{' '}
            <span className="font-bold text-foreground">$ 120.000</span>
            {' · '}IVA estimado: <span className="font-bold text-foreground">$ 22.800</span>
          </div>
        </Card>

        <Card
          title="Deducciones variables"
          subtitle="Lista configurable por contrato"
          action={
            <GhostButton>
              <Plus className="h-4 w-4" />
              Agregar deduccion
            </GhostButton>
          }
        >
          <table className="w-full text-left text-sm text-muted">
            <thead className="border-b border-border bg-surface-hover text-xs uppercase text-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Concepto</th>
                <th className="px-4 py-3 text-right font-semibold">%</th>
                <th className="px-4 py-3 font-semibold">Base</th>
                <th className="px-4 py-3 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {deducciones.map((d) => (
                <tr key={d.name} className="hover:bg-surface-hover">
                  <td className="px-4 py-3 font-medium text-foreground">{d.name}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                    {d.pct}
                  </td>
                  <td className="px-4 py-3 text-xs">{d.base}</td>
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
            <tfoot className="border-t border-border bg-surface-hover">
              <tr>
                <td className="px-4 py-3 text-sm font-bold text-foreground">Total deducciones</td>
                <td className="px-4 py-3 text-right text-sm font-bold tabular-nums text-foreground">
                  6,20%
                </td>
                <td className="px-4 py-3" colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </Card>
      </section>

      <Card
        title="Colaboradores del contrato"
        subtitle="Acceso por membresia y rol"
        action={
          <GhostButton>
            <UserPlus className="h-4 w-4" />
            Invitar
          </GhostButton>
        }
      >
        <table className="w-full text-left text-sm text-muted">
          <thead className="border-b border-border bg-surface-hover text-xs uppercase text-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Correo</th>
              <th className="px-4 py-3 font-semibold">Rol</th>
              <th className="px-4 py-3 text-right font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {miembros.map((m) => (
              <tr key={m.email} className="hover:bg-surface-hover">
                <td className="px-4 py-3 font-medium text-foreground">{m.name}</td>
                <td className="px-4 py-3">{m.email}</td>
                <td className="px-4 py-3">
                  <Badge tone={m.tone}>{m.rol}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <button className="rounded-lg border border-status-suspendido-text/20 bg-status-suspendido-bg px-2.5 py-1.5 text-xs font-semibold text-status-suspendido-text">
                    Revocar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </PreviewShell>
  );
}

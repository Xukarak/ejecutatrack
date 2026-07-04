import { Building2, CalendarDays, Info, Save } from 'lucide-react';
import {
  Callout,
  Card,
  Chip,
  FakeInput,
  FieldLabel,
  GhostButton,
  PageIntro,
  PreviewShell,
  PrimaryButton,
} from '../ui';

export default function ContratoFormPreviewPage() {
  return (
    <PreviewShell
      active="Mis contratos"
      headerTitle="Nuevo contrato"
      headerSubtitle="Formulario de registro de contrato de obra"
      actions={
        <PrimaryButton>
          <Save className="h-4 w-4" />
          <span className="hidden sm:inline">Guardar contrato</span>
        </PrimaryButton>
      }
      sideNote="Los campos obligatorios se marcan con asterisco en color primario."
    >
      <PageIntro
        chip="Registro"
        title="Crear contrato"
        description="Datos generales, valor contractual y fechas. Al guardar se crean la configuracion tributaria y las deducciones sugeridas."
        meta={<Chip>Paso 1 de 1</Chip>}
      />

      <Callout tone="ok" title="Automatico al guardar" icon={Info}>
        El creador queda como director del contrato, se crea la configuracion AIU/IVA (19%) y se
        sugieren las deducciones mas comunes en 0%.
      </Callout>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Datos generales" subtitle="Identificacion del contrato" padded>
          <div className="flex flex-col gap-4">
            <div>
              <FieldLabel>
                Nombre del contrato <span className="text-primary">*</span>
              </FieldLabel>
              <FakeInput value="Adecuaciones Alcaldia de Curumani" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel>
                  Numero / Codigo <span className="text-primary">*</span>
                </FieldLabel>
                <FakeInput value="LP-001-2026" />
              </div>
              <div>
                <FieldLabel>Estado inicial</FieldLabel>
                <FakeInput value="En planificacion" />
              </div>
            </div>
            <div>
              <FieldLabel>
                Entidad contratante <span className="text-primary">*</span>
              </FieldLabel>
              <FakeInput value="Alcaldia Municipal de Curumani" />
            </div>
            <div>
              <FieldLabel>Ubicacion / Obra</FieldLabel>
              <FakeInput value="Curumani, Cesar" subtle />
            </div>
          </div>
        </Card>

        <Card title="Presupuesto y fechas" subtitle="Valor contractual y plazo" padded>
          <div className="flex flex-col gap-4">
            <div>
              <FieldLabel>
                Valor inicial (COP) <span className="text-primary">*</span>
              </FieldLabel>
              <FakeInput value="$ 1.284.000.000" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel>
                  Fecha de inicio <span className="text-primary">*</span>
                </FieldLabel>
                <FakeInput value="2026-01-15" />
              </div>
              <div>
                <FieldLabel>
                  Terminacion estimada <span className="text-primary">*</span>
                </FieldLabel>
                <FakeInput value="2026-11-30" />
              </div>
            </div>
            <div>
              <FieldLabel>Observaciones</FieldLabel>
              <div className="flex h-24 items-start rounded-lg border border-border bg-input px-3 py-2 text-sm text-subtle">
                Polizas, actas de inicio y notas administrativas...
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-input p-3 text-xs text-muted">
              <CalendarDays className="h-4 w-4 flex-none text-primary" />
              Plazo estimado: 10,5 meses
              <Building2 className="ml-4 h-4 w-4 flex-none text-primary" />
              Entidad publica
            </div>
          </div>
        </Card>
      </section>

      <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
        <GhostButton>Cancelar</GhostButton>
        <PrimaryButton>
          <Save className="h-4 w-4" />
          Guardar contrato
        </PrimaryButton>
      </div>
    </PreviewShell>
  );
}

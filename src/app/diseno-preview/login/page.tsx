import { HardHat, LogIn } from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { FakeInput, FieldLabel } from '../ui';

export default function LoginPreviewPage() {
  return (
    <main className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border px-6">
        <span className="text-lg font-semibold">
          Ejecuta<span className="text-primary">Track</span>
        </span>
        <ThemeToggle />
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <HardHat className="h-3.5 w-3.5" />
              Control de obra civil
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              Ejecuta<span className="text-primary">Track</span>
            </h1>
            <p className="mt-2 text-sm text-muted">
              Programacion, costos y rentabilidad del contrato en tiempo real.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-surface p-8">
            <h2 className="text-lg font-semibold text-foreground">Iniciar sesion</h2>
            <p className="mt-1 text-sm text-muted">Ingresa tus credenciales de acceso</p>

            <div className="mt-6 flex flex-col gap-4">
              <div>
                <FieldLabel>Correo electronico</FieldLabel>
                <FakeInput value="ingeniero@constructora.com" subtle />
              </div>
              <div>
                <FieldLabel>Contrasena</FieldLabel>
                <FakeInput value="••••••••" subtle />
              </div>

              <button
                className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                type="button"
              >
                <LogIn className="h-4 w-4" />
                Ingresar al sistema
              </button>
            </div>

            <p className="mt-6 text-center text-sm text-muted">
              ¿No tienes cuenta? <span className="font-semibold text-primary">Registrate aqui</span>
            </p>
          </div>

          <p className="mt-6 text-center text-xs leading-5 text-subtle">
            El mismo login funciona en Modo Oscuro, Claro y Campo — cambia el tema con el boton del
            encabezado.
          </p>
        </div>
      </div>
    </main>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { login } from '@/services/auth';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';

export default function LoginPage() {
  const router = useRouter();
  const supabase = useSupabaseBrowser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validaciones básicas locales
    if (!email || !password) {
      setError('Por favor, completa todos los campos.');
      setLoading(false);
      return;
    }

    try {
      await login(email, password, supabase);
      // Redirigir al dashboard al iniciar sesión exitosamente
      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Credenciales inválidas. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        {/* Marca/Logo */}
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Ejecuta<span className="text-primary">Track</span>
          </h1>
          <p className="mt-2 text-sm text-neutral-400">Control de contratos de obra civil y vías</p>
        </div>

        {/* Tarjeta de Formulario */}
        <div className="bg-surface border border-neutral-800 rounded-xl p-8 shadow-xl">
          <h2 className="text-xl font-semibold text-white mb-2">Iniciar Sesión</h2>
          <p className="text-sm text-neutral-400 mb-6">Ingresa tus credenciales de acceso</p>

          {/* Mensaje de Error */}
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
              {error}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Campo: Correo */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-neutral-200 mb-2">
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                placeholder="ingeniero@constructora.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>

            {/* Campo: Contraseña */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="password" className="block text-sm font-medium text-neutral-200">
                  Contraseña
                </label>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            {/* Botón de Entrada */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary-hover font-semibold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-primary-foreground"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Ingresando...
                </>
              ) : (
                'Ingresar al sistema'
              )}
            </button>
          </form>

          {/* Enlace a Registro */}
          <div className="mt-6 text-center text-sm">
            <span className="text-neutral-400">¿No tienes cuenta? </span>
            <Link href="/registro" className="text-primary hover:underline font-medium">
              Regístrate aquí
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

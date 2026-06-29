'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { registro } from '@/services/auth';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { UserRole } from '@/types/schema';

export default function RegistroPage() {
  const router = useRouter();
  const supabase = useSupabaseBrowser();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('director');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validaciones básicas locales
    if (!fullName || !email || !password) {
      setError('Por favor, completa todos los campos.');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      setLoading(false);
      return;
    }

    try {
      await registro(email, password, fullName, role, supabase);
      // Redirigir al dashboard al registrarse exitosamente
      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Ocurrió un error en el registro. Inténtalo de nuevo.',
      );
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
          <p className="mt-2 text-sm text-neutral-400">Únete a la plataforma de control de obras</p>
        </div>

        {/* Tarjeta de Formulario */}
        <div className="bg-surface border border-neutral-800 rounded-xl p-8 shadow-xl">
          <h2 className="text-xl font-semibold text-white mb-2">Crear Cuenta</h2>
          <p className="text-sm text-neutral-400 mb-6">Regístrate para gestionar tus contratos</p>

          {/* Mensaje de Error */}
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
              {error}
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Campo: Nombre Completo */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-neutral-200 mb-2">
                Nombre completo *
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                placeholder="Ing. Carlos Mendoza"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={loading}
              />
            </div>

            {/* Campo: Correo */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-neutral-200 mb-2">
                Correo electrónico *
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
              <label htmlFor="password" className="block text-sm font-medium text-neutral-200 mb-2">
                Contraseña (mínimo 6 caracteres) *
              </label>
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

            {/* Campo: Rol */}
            <div>
              <label htmlFor="role" className="block text-sm font-medium text-neutral-200 mb-2">
                Rol en el sistema
              </label>
              <select
                id="role"
                name="role"
                className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                disabled={loading}
              >
                <option value="director">Director Administrativo / de Obra</option>
                <option value="residente">Ingeniero Residente (Campo)</option>
                <option value="interventor">Interventor / Supervisor</option>
                <option value="contratista">Contratista</option>
              </select>
            </div>

            {/* Botón de Registro */}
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
                  Creando cuenta...
                </>
              ) : (
                'Registrarse'
              )}
            </button>
          </form>

          {/* Enlace a Login */}
          <div className="mt-6 text-center text-sm">
            <span className="text-neutral-400">¿Ya tienes cuenta? </span>
            <Link href="/login" className="text-primary hover:underline font-medium">
              Inicia sesión aquí
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

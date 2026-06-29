'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { logout, getCurrentProfile } from '@/services/auth';
import { Profile } from '@/types/schema';

export default function Navbar() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const p = await getCurrentProfile();
        setProfile(p);
      } catch (err) {
        console.error('Error al cargar perfil en navbar:', err);
      }
    }
    loadProfile();
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    }
  };

  return (
    <nav className="bg-surface border-b border-neutral-800 px-6 py-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        {/* Logo */}
        <Link href="/" className="text-xl font-bold tracking-tight text-white hover:opacity-90">
          Ejecuta<span className="text-primary">Track</span>
        </Link>

        {/* Acciones del Usuario */}
        <div className="flex items-center gap-4">
          {profile && (
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-sm font-medium text-white">{profile.full_name}</span>
              <span className="text-xs text-neutral-400 capitalize">{profile.role}</span>
            </div>
          )}

          {/* Círculo de Inicial */}
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800 text-white font-medium select-none border border-neutral-700 text-sm">
            {profile ? profile.full_name.charAt(0).toUpperCase() : 'U'}
          </div>

          {/* Botón de Cerrar Sesión */}
          <button
            onClick={handleLogout}
            className="text-xs text-neutral-400 hover:text-white bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 px-3 py-1.5 rounded-lg transition-all cursor-pointer font-medium"
            title="Cerrar sesión"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    </nav>
  );
}

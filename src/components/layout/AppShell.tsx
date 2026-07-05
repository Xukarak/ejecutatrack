'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Folder,
  Settings,
  List,
  Calendar,
  Wallet,
  Users,
  PieChart,
  FileText,
  Plus,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { logout } from '@/services/auth';
import type { Profile } from '@/types/schema';
import ThemeToggle from '@/components/layout/ThemeToggle';

type NavLink = {
  href?: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
};

export default function AppShell({
  profile,
  children,
}: {
  profile: Profile | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useSupabaseBrowser();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const match = pathname.match(/^\/contratos\/([^/]+)/);
  const contractId = match && match[1] !== 'nuevo' ? match[1] : null;

  const globalNav: NavLink[] = [{ href: '/', label: 'Mis contratos', icon: Folder }];

  const contractNav: NavLink[] = contractId
    ? [
        { href: `/contratos/${contractId}/configuracion`, label: 'Configuración', icon: Settings },
        { href: `/contratos/${contractId}/presupuesto`, label: 'Presupuesto', icon: List },
        {
          href: `/contratos/${contractId}/programacion`,
          label: 'Programación y avance',
          icon: Calendar,
        },
        { href: `/contratos/${contractId}/costos`, label: 'Costos', icon: Wallet },
        {
          href: `/contratos/${contractId}/subcontratistas`,
          label: 'Subcontratistas',
          icon: Users,
        },
        {
          href: `/contratos/${contractId}/dashboard`,
          label: 'Dashboard financiero',
          icon: PieChart,
        },
        { href: `/contratos/${contractId}/reportes`, label: 'Reportes', icon: FileText },
      ]
    : [];

  const isActive = (href?: string) =>
    !!href && (href === '/' ? pathname === '/' : pathname.startsWith(href));

  const handleLogout = async () => {
    try {
      await logout(supabase);
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    }
  };

  const renderNav = (items: NavLink[], expanded: boolean) =>
    items.map((item) => {
      const Icon = item.icon;
      const base = 'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors';
      if (item.disabled) {
        return (
          <div
            key={item.label}
            title="Próximamente"
            className={`${base} text-subtle cursor-not-allowed`}
          >
            <Icon className="h-4 w-4 flex-none" />
            {expanded && <span className="truncate">{item.label}</span>}
            {expanded && <span className="ml-auto text-[10px] text-subtle">pronto</span>}
          </div>
        );
      }
      const active = isActive(item.href);
      return (
        <Link
          key={item.label}
          href={item.href!}
          onClick={() => setMobileOpen(false)}
          title={item.label}
          className={`${base} ${
            active
              ? 'bg-primary/10 text-primary'
              : 'text-muted hover:bg-surface-hover hover:text-foreground'
          }`}
        >
          <Icon className="h-4 w-4 flex-none" />
          {expanded && <span className="truncate">{item.label}</span>}
        </Link>
      );
    });

  const sidebarContent = (expanded: boolean) => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 px-4 border-b border-border">
        {expanded ? (
          <span className="text-lg font-semibold tracking-tight">
            Ejecuta<span className="text-primary">Track</span>
          </span>
        ) : (
          <span className="text-lg font-semibold text-primary">E</span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 flex flex-col gap-1">
        {renderNav(globalNav, expanded)}

        {contractNav.length > 0 && (
          <>
            {expanded && (
              <div className="mt-4 mb-1 px-3 text-[11px] uppercase tracking-wider text-subtle">
                Contrato
              </div>
            )}
            {!expanded && <div className="my-2 border-t border-border" />}
            {renderNav(contractNav, expanded)}
          </>
        )}
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-surface-hover text-sm font-medium text-foreground">
            {profile ? profile.full_name.charAt(0).toUpperCase() : 'U'}
          </div>
          {expanded && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm text-foreground">
                {profile?.full_name ?? 'Usuario'}
              </div>
              <div className="truncate text-xs capitalize text-subtle">{profile?.role ?? ''}</div>
            </div>
          )}
          {expanded && (
            <button
              onClick={handleLogout}
              title="Cerrar sesión"
              className="flex-none rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-foreground transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar — desktop */}
      <aside
        className={`hidden md:flex flex-col flex-none border-r border-border bg-sidebar transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent(!collapsed)}
      </aside>

      {/* Sidebar — drawer móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute left-0 top-0 h-full w-64 border-r border-border bg-sidebar">
            <div className="absolute right-2 top-3">
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:text-foreground cursor-pointer"
                aria-label="Cerrar menú"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Columna principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 flex-none items-center justify-between gap-3 border-b border-border px-4">
          <div className="flex items-center gap-2">
            {/* Botón menú móvil */}
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-foreground cursor-pointer"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* Botón colapsar (desktop) */}
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="hidden md:inline-flex rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-foreground cursor-pointer"
              aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
            >
              {collapsed ? (
                <ChevronRight className="h-5 w-5" />
              ) : (
                <ChevronLeft className="h-5 w-5" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/contratos/nuevo"
              className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nuevo contrato</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

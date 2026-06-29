'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import { getContracts } from '@/services/contracts';
import { Contract } from '@/types/schema';

export default function DashboardPage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadContracts() {
      try {
        const list = await getContracts();
        setContracts(list);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error al cargar contratos.');
      } finally {
        setLoading(false);
      }
    }
    loadContracts();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'ejecucion':
        return 'bg-status-ejecucion-bg text-status-ejecucion-text';
      case 'planificacion':
        return 'bg-status-planificacion-bg text-status-planificacion-text';
      case 'suspendido':
        return 'bg-status-suspendido-bg text-status-suspendido-text';
      case 'liquidado':
        return 'bg-status-liquidado-bg text-status-liquidado-text';
      default:
        return 'bg-neutral-800 text-neutral-400';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'ejecucion':
        return 'En Ejecución';
      case 'planificacion':
        return 'En Planificación';
      case 'suspendido':
        return 'Suspendido';
      case 'liquidado':
        return 'Liquidado';
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-background text-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col">
        {/* Cabecera del Dashboard */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Dashboard de Contratos</h1>
            <p className="text-sm text-neutral-400 mt-1">
              Monitoreo técnico y financiero de tus proyectos
            </p>
          </div>

          <Link
            href="/contratos/nuevo"
            className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-all text-sm cursor-pointer shadow-lg"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
              stroke="currentColor"
              className="w-4 h-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Nuevo Contrato
          </Link>
        </div>

        {/* Mensaje de Error */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
            {error}
          </div>
        )}

        {/* Listado de Contratos */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 flex-1 items-start">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-surface border border-neutral-800 rounded-xl p-6 h-48 animate-pulse"
              />
            ))}
          </div>
        ) : contracts.length === 0 ? (
          /* Estado Vacío */
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-neutral-850 rounded-xl p-12 text-center bg-surface/30">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="w-12 h-12 text-neutral-500 mb-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
              />
            </svg>
            <h3 className="text-lg font-medium text-white mb-1">No hay contratos activos</h3>
            <p className="text-sm text-neutral-400 max-w-sm mb-6">
              Para comenzar a realizar el control técnico y financiero, debes registrar tu primer
              contrato de obra.
            </p>
            <Link
              href="/contratos/nuevo"
              className="bg-neutral-800 text-neutral-200 hover:bg-neutral-700 font-semibold px-4 py-2.5 rounded-lg transition-all text-sm cursor-pointer border border-neutral-700"
            >
              Crear tu primer contrato
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {contracts.map((c) => (
              <Link
                key={c.id}
                href={`/contratos/${c.id}/configuracion`}
                className="bg-surface border border-neutral-800 hover:border-neutral-700 hover:bg-surface-hover rounded-xl p-6 transition-all duration-200 flex flex-col gap-4 group cursor-pointer shadow-lg"
              >
                {/* Nombre y Estado */}
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-lg text-white group-hover:text-primary transition-colors truncate">
                      {c.name}
                    </h3>
                    <span className="text-xs text-neutral-400 block mt-1 truncate">{c.client}</span>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap capitalize ${getStatusBadgeClass(c.status)}`}
                  >
                    {getStatusLabel(c.status)}
                  </span>
                </div>

                {/* Valor */}
                <div className="mt-2">
                  <span className="text-xs text-neutral-500 block">Valor del Contrato</span>
                  <span className="font-bold text-xl md:text-2xl text-white tracking-tight block">
                    {formatCurrency(c.initial_value)}
                  </span>
                </div>

                {/* Barra de progreso de avance físico (Sección neutral azul por sugerencia de UI) */}
                <div className="mt-2 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-400">Avance Físico</span>
                    <span className="font-semibold text-primary">0.00%</span>
                  </div>
                  <div className="h-2 w-full bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary/70 transition-all duration-300"
                      style={{ width: '0%' }}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import { createContract } from '@/services/contracts';
import { ContractStatus } from '@/types/schema';

export default function NuevoContratoPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [client, setClient] = useState('');
  const [initialValue, setInitialValue] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<ContractStatus>('planificacion');
  const [location, setLocation] = useState('');
  const [observations, setObservations] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validaciones básicas locales
    if (!name || !code || !client || !initialValue || !startDate || !endDate) {
      setError('Por favor, completa todos los campos marcados con asterisco (*).');
      setLoading(false);
      return;
    }

    const valueNum = parseFloat(initialValue);
    if (isNaN(valueNum) || valueNum < 0) {
      setError('El valor inicial del contrato debe ser una cantidad positiva.');
      setLoading(false);
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      setError('La fecha de terminación estimada no puede ser anterior a la fecha de inicio.');
      setLoading(false);
      return;
    }

    try {
      await createContract({
        name,
        code,
        client,
        initial_value: valueNum,
        start_date: startDate,
        end_date: endDate,
        status,
        location: location || null,
        observations: observations || null,
      });

      // Redirigir al listado principal tras crear con éxito
      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Error al guardar el contrato. Inténtalo de nuevo.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 flex flex-col">
        {/* Cabecera */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Crear Nuevo Contrato</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Ingresa los parámetros iniciales del presupuesto y cronograma de obra
          </p>
        </div>

        {/* Mensaje de Error */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
            {error}
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            {/* Columna 1: Datos Generales */}
            <div className="bg-surface border border-neutral-800 rounded-xl p-6 flex flex-col gap-5 shadow-lg">
              <h2 className="text-lg font-semibold text-white border-b border-neutral-800 pb-3 flex items-center gap-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                  stroke="currentColor"
                  className="w-4 h-4 text-primary"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                  />
                </svg>
                Datos Generales
              </h2>

              {/* Nombre */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-neutral-200 mb-2">
                  Nombre del Contrato *
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  placeholder="Ej: Construcción Placa Huella Sector 2"
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                />
              </div>

              {/* Código */}
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-neutral-200 mb-2">
                  Número o Código de Contrato *
                </label>
                <input
                  id="code"
                  type="text"
                  required
                  placeholder="Ej: LP-001-2026"
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={loading}
                />
              </div>

              {/* Cliente */}
              <div>
                <label htmlFor="client" className="block text-sm font-medium text-neutral-200 mb-2">
                  Entidad Contratante o Cliente *
                </label>
                <input
                  id="client"
                  type="text"
                  required
                  placeholder="Ej: Alcaldía Municipal o Gobernación"
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  disabled={loading}
                />
              </div>

              {/* Estado */}
              <div>
                <label htmlFor="status" className="block text-sm font-medium text-neutral-200 mb-2">
                  Estado Inicial
                </label>
                <select
                  id="status"
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ContractStatus)}
                  disabled={loading}
                >
                  <option value="planificacion">En Planificación</option>
                  <option value="ejecucion">En Ejecución</option>
                  <option value="suspendido">Suspendido</option>
                  <option value="liquidado">Liquidado</option>
                </select>
              </div>

              {/* Ubicación */}
              <div>
                <label
                  htmlFor="location"
                  className="block text-sm font-medium text-neutral-200 mb-2"
                >
                  Ubicación / Obra
                </label>
                <input
                  id="location"
                  type="text"
                  placeholder="Ej: Vereda El Pedregal"
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Columna 2: Presupuesto, Fechas y Notas */}
            <div className="bg-surface border border-neutral-800 rounded-xl p-6 flex flex-col gap-5 shadow-lg">
              <h2 className="text-lg font-semibold text-white border-b border-neutral-800 pb-3 flex items-center gap-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                  stroke="currentColor"
                  className="w-4 h-4 text-primary"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6v12m-3-2.818l.879-.659c1.171-.879 3.07-.879 4.242 0 1.172.879 1.172 2.303 0 3.182C13.536 22.219 12.768 22 12 22c-.768 0-1.536-.22-2.121-.636m-3-10.818l.879-.659c1.171-.879 3.07-.879 4.242 0 1.172.879 1.172 2.303 0 3.182C13.536 12.219 12.768 12 12 12c-.768 0-1.536-.22-2.121-.636m-3-4.818L12 2m0 0L6.636 5.636M12 2v20"
                  />
                </svg>
                Presupuesto y Fechas
              </h2>

              {/* Valor Contractual */}
              <div>
                <label
                  htmlFor="initialValue"
                  className="block text-sm font-medium text-neutral-200 mb-2"
                >
                  Valor Inicial del Contrato (COP) *
                </label>
                <input
                  id="initialValue"
                  type="number"
                  required
                  placeholder="500000000"
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                  value={initialValue}
                  onChange={(e) => setInitialValue(e.target.value)}
                  disabled={loading}
                />
              </div>

              {/* Fechas */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="startDate"
                    className="block text-sm font-medium text-neutral-200 mb-2"
                  >
                    Fecha de Inicio *
                  </label>
                  <input
                    id="startDate"
                    type="date"
                    required
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    disabled={loading}
                  />
                </div>
                <div>
                  <label
                    htmlFor="endDate"
                    className="block text-sm font-medium text-neutral-200 mb-2"
                  >
                    Terminación Est. *
                  </label>
                  <input
                    id="endDate"
                    type="date"
                    required
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Observaciones */}
              <div>
                <label
                  htmlFor="observations"
                  className="block text-sm font-medium text-neutral-200 mb-2"
                >
                  Observaciones
                </label>
                <textarea
                  id="observations"
                  rows={4}
                  placeholder="Detalles administrativos, número de póliza, etc."
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm resize-none"
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Acciones */}
          <div className="flex items-center justify-end gap-4 mt-4 border-t border-neutral-850 pt-6">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="bg-neutral-800 text-neutral-200 hover:bg-neutral-700 font-semibold px-5 py-2.5 rounded-lg transition-all text-sm cursor-pointer border border-neutral-700 disabled:opacity-50"
              disabled={loading}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={loading}
              className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-5 py-2.5 rounded-lg flex items-center gap-2 transition-all text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? (
                'Guardando...'
              ) : (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2.5"
                    stroke="currentColor"
                    className="w-4 h-4"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  Guardar Contrato
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

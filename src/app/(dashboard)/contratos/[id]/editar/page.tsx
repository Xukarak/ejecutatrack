'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { getContractById, updateContract } from '@/services/contracts';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { ContractStatus } from '@/types/schema';

export default function EditarContratoPage() {
  const router = useRouter();
  const { id } = useParams() as { id: string };
  const supabase = useSupabaseBrowser();

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [client, setClient] = useState('');
  const [initialValue, setInitialValue] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<ContractStatus>('planificacion');
  const [location, setLocation] = useState('');
  const [observations, setObservations] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadContract() {
      try {
        const c = await getContractById(id, supabase);
        if (!c) {
          setError('El contrato solicitado no existe.');
          return;
        }
        setName(c.name);
        setCode(c.code);
        setClient(c.client);
        setInitialValue(c.initial_value.toString());
        setStartDate(c.start_date);
        setEndDate(c.end_date);
        setStatus(c.status);
        setLocation(c.location ?? '');
        setObservations(c.observations ?? '');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error al cargar el contrato.');
      } finally {
        setLoading(false);
      }
    }
    loadContract();
  }, [id, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    if (!name || !code || !client || !initialValue || !startDate || !endDate) {
      setError('Por favor, completa todos los campos marcados con asterisco (*).');
      setSaving(false);
      return;
    }

    const valueNum = parseFloat(initialValue);
    if (isNaN(valueNum) || valueNum < 0) {
      setError('El valor inicial del contrato debe ser una cantidad positiva.');
      setSaving(false);
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      setError('La fecha de terminación estimada no puede ser anterior a la fecha de inicio.');
      setSaving(false);
      return;
    }

    try {
      await updateContract(
        id,
        {
          name,
          code,
          client,
          initial_value: valueNum,
          start_date: startDate,
          end_date: endDate,
          status,
          location: location || null,
          observations: observations || null,
        },
        supabase,
      );
      router.push(`/contratos/${id}/configuracion`);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al actualizar el contrato.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200 text-sm';

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col px-6 py-8">
      <Link
        href={`/contratos/${id}/configuracion`}
        className="text-xs text-neutral-400 hover:text-primary mb-6 flex items-center gap-1.5 transition-colors"
      >
        ← Volver a Configuración
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold">Editar Contrato</h1>
        <p className="text-sm text-neutral-400 mt-1">Actualiza los datos generales del contrato</p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-surface border border-neutral-800 rounded-xl p-8 h-80 animate-pulse" />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="bg-surface border border-neutral-800 rounded-xl p-6 flex flex-col gap-5 shadow-lg">
              <h2 className="text-lg font-semibold text-white border-b border-neutral-800 pb-3">
                Datos Generales
              </h2>

              <div>
                <label htmlFor="name" className="block text-sm font-medium text-neutral-200 mb-2">
                  Nombre del Contrato *
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div>
                <label htmlFor="code" className="block text-sm font-medium text-neutral-200 mb-2">
                  Número o Código de Contrato *
                </label>
                <input
                  id="code"
                  type="text"
                  required
                  className={inputClass}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div>
                <label htmlFor="client" className="block text-sm font-medium text-neutral-200 mb-2">
                  Entidad Contratante o Cliente *
                </label>
                <input
                  id="client"
                  type="text"
                  required
                  className={inputClass}
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div>
                <label htmlFor="status" className="block text-sm font-medium text-neutral-200 mb-2">
                  Estado
                </label>
                <select
                  id="status"
                  className={inputClass}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ContractStatus)}
                  disabled={saving}
                >
                  <option value="planificacion">En Planificación</option>
                  <option value="ejecucion">En Ejecución</option>
                  <option value="suspendido">Suspendido</option>
                  <option value="liquidado">Liquidado</option>
                </select>
              </div>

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
                  className={inputClass}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

            <div className="bg-surface border border-neutral-800 rounded-xl p-6 flex flex-col gap-5 shadow-lg">
              <h2 className="text-lg font-semibold text-white border-b border-neutral-800 pb-3">
                Presupuesto y Fechas
              </h2>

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
                  className={inputClass}
                  value={initialValue}
                  onChange={(e) => setInitialValue(e.target.value)}
                  disabled={saving}
                />
              </div>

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
                    className={inputClass}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    disabled={saving}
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
                    className={inputClass}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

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
                  className={`${inputClass} resize-none`}
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-4 mt-4 border-t border-neutral-850 pt-6">
            <button
              type="button"
              onClick={() => router.push(`/contratos/${id}/configuracion`)}
              className="bg-neutral-800 text-neutral-200 hover:bg-neutral-700 font-semibold px-5 py-2.5 rounded-lg transition-all text-sm cursor-pointer border border-neutral-700 disabled:opacity-50"
              disabled={saving}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving}
              className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-5 py-2.5 rounded-lg flex items-center gap-2 transition-all text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {saving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

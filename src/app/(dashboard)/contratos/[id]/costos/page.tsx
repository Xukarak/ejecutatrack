'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getContractById, getContractMembers } from '@/services/contracts';
import { getItems } from '@/services/items';
import {
  getCostRecords,
  createCostRecord,
  updateCostRecord,
  deleteCostRecord,
} from '@/services/costs';
import { getCurrentUser } from '@/services/auth';
import { Contract, ContractItem, CostRecord, CostCategory } from '@/types/schema';

export default function CostosContratoPage() {
  const { id } = useParams() as { id: string };
  const supabase = useSupabaseBrowser();

  const [contract, setContract] = useState<Contract | null>(null);
  const [items, setItems] = useState<ContractItem[]>([]);
  const [costs, setCosts] = useState<CostRecord[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filtros locales
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');

  // Estados del Modal Form
  const [showModal, setShowModal] = useState(false);
  const [editingCost, setEditingCost] = useState<CostRecord | null>(null);
  const [costDate, setCostDate] = useState('');
  const [costCategory, setCostCategory] = useState<CostCategory>('materiales');
  const [costConcept, setCostConcept] = useState('');
  const [costValue, setCostValue] = useState('');
  const [costProvider, setCostProvider] = useState('');
  const [costItemId, setCostItemId] = useState('');
  const [costObservations, setCostObservations] = useState('');
  const [costSupportUrl, setCostSupportUrl] = useState('');

  const loadData = useCallback(async () => {
    try {
      const c = await getContractById(id, supabase);
      if (!c) {
        setError('El contrato solicitado no existe.');
        setLoading(false);
        return;
      }
      setContract(c);

      const itemsList = await getItems(id, supabase);
      setItems(itemsList);

      // Cargar costos con filtros activos
      const activeFilters = {
        category: filterCategory || undefined,
        startDate: filterStartDate || undefined,
        endDate: filterEndDate || undefined,
      };
      const costsList = await getCostRecords(id, supabase, activeFilters);
      setCosts(costsList);

      // Validar permisos
      const members = await getContractMembers(id, supabase);
      const user = await getCurrentUser(supabase);
      if (user) {
        const membership = members.find((m) => m.user_id === user.id);
        setCanEdit(membership?.role === 'director' || membership?.role === 'residente');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los costos del contrato.');
    } finally {
      setLoading(false);
    }
  }, [id, supabase, filterCategory, filterStartDate, filterEndDate]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  // Limpiar filtros
  const handleClearFilters = () => {
    setFilterCategory('');
    setFilterStartDate('');
    setFilterEndDate('');
  };

  const handleOpenCreateModal = () => {
    setEditingCost(null);
    // Fecha por defecto hoy
    const today = new Date().toISOString().split('T')[0];
    setCostDate(today);
    setCostCategory('materiales');
    setCostConcept('');
    setCostValue('');
    setCostProvider('');
    setCostItemId('');
    setCostObservations('');
    setCostSupportUrl('');
    setError(null);
    setSuccess(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (cost: CostRecord) => {
    setEditingCost(cost);
    setCostDate(cost.date);
    setCostCategory(cost.category);
    setCostConcept(cost.concept);
    setCostValue(cost.value.toString());
    setCostProvider(cost.provider || '');
    setCostItemId(cost.item_id || '');
    setCostObservations(cost.observations || '');
    setCostSupportUrl(cost.support_url || '');
    setError(null);
    setSuccess(null);
    setShowModal(true);
  };

  const handleDeleteCost = async (costId: string) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este registro de costo?')) return;
    setError(null);
    setSuccess(null);
    try {
      await deleteCostRecord(id, costId, supabase);
      setSuccess('Costo eliminado correctamente.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el costo.');
    }
  };

  const handleSaveCost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const val = parseFloat(costValue);

    if (!costDate || !costConcept.trim() || isNaN(val) || val <= 0) {
      setError('Por favor, ingresa una fecha, concepto y un valor positivo.');
      setSaving(false);
      return;
    }

    const payload = {
      date: costDate,
      category: costCategory,
      concept: costConcept.trim(),
      value: val,
      provider: costProvider.trim() || null,
      item_id: costItemId || null,
      support_url: costSupportUrl.trim() || null,
      observations: costObservations.trim() || null,
    };

    try {
      if (editingCost) {
        await updateCostRecord(id, editingCost.id, payload, supabase);
        setSuccess('Costo actualizado correctamente.');
      } else {
        await createCostRecord(id, payload, supabase);
        setSuccess('Costo registrado correctamente.');
      }
      setShowModal(false);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar el costo.');
    } finally {
      setSaving(false);
    }
  };

  // Calcular el Costo Real Acumulado (CRA) de los registros cargados
  const cra = useMemo(() => {
    return costs.reduce((acc, curr) => acc + curr.value, 0);
  }, [costs]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getCategoryLabel = (cat: CostCategory) => {
    const labels: Record<CostCategory, string> = {
      materiales: 'Materiales',
      mano_obra: 'Mano de Obra',
      equipos: 'Equipos',
      transporte: 'Transporte',
      seguridad_social: 'Seguridad Social',
      administrativos: 'Administrativos',
      otros: 'Otros',
    };
    return labels[cat] || cat;
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-6 py-8">
      {/* Enlace para volver */}
      <Link
        href="/"
        className="text-xs text-neutral-400 hover:text-primary mb-6 flex items-center gap-1.5 transition-colors"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="2"
          stroke="currentColor"
          className="w-3.5 h-3.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
          />
        </svg>
        Volver a Contratos
      </Link>

      {/* Cabecera y Resumen CRA */}
      {contract && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 border-b border-neutral-800 pb-6">
          <div>
            <h1 className="text-2xl font-bold">{contract.name}</h1>
            <p className="text-sm text-neutral-400 mt-1">
              Control de costos reales acumulados (CRA)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="bg-surface border border-neutral-850 p-4 rounded-xl shadow-lg min-w-48">
              <span className="text-[10px] text-neutral-500 uppercase tracking-wider block font-semibold">
                Costo Real Acumulado (CRA)
              </span>
              <span className="text-lg font-bold text-white block mt-0.5">
                {formatCurrency(cra)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Notificaciones */}
      {success && (
        <div className="mb-6 p-4 rounded-lg bg-status-ejecucion-bg border border-primary/20 text-status-ejecucion-text text-sm flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="2.5"
            stroke="currentColor"
            className="w-5 h-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          {success}
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
          {error}
        </div>
      )}

      {/* Panel de Filtros */}
      <div className="bg-surface border border-neutral-800 rounded-xl p-6 shadow-lg mb-8">
        <h3 className="text-sm font-semibold mb-4 text-white">Filtros de Búsqueda</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs text-neutral-400 mb-1.5 font-medium">Categoría</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-xs"
            >
              <option value="">Todas</option>
              <option value="materiales">Materiales</option>
              <option value="mano_obra">Mano de Obra</option>
              <option value="equipos">Equipos</option>
              <option value="transporte">Transporte</option>
              <option value="seguridad_social">Seguridad Social</option>
              <option value="administrativos">Administrativos</option>
              <option value="otros">Otros</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-neutral-400 mb-1.5 font-medium">Desde</label>
            <input
              type="date"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-xs"
            />
          </div>

          <div>
            <label className="block text-xs text-neutral-400 mb-1.5 font-medium">Hasta</label>
            <input
              type="date"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-xs"
            />
          </div>

          <div>
            <button
              onClick={handleClearFilters}
              className="w-full bg-neutral-800 text-neutral-200 hover:bg-neutral-700 font-semibold px-4 py-2.5 rounded-lg text-xs cursor-pointer border border-neutral-700 transition-colors"
            >
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Listado de Costos */}
      <div className="bg-surface border border-neutral-800 rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4 mb-6">
          <h2 className="text-base font-semibold">Registro de Egresos</h2>
          {canEdit && (
            <button
              onClick={handleOpenCreateModal}
              className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all text-sm cursor-pointer shadow-md"
            >
              + Nuevo Costo
            </button>
          )}
        </div>

        {loading ? (
          <div className="h-64 animate-pulse bg-neutral-950/20 rounded-xl" />
        ) : costs.length === 0 ? (
          <div className="py-12 text-center text-sm text-neutral-500 border border-dashed border-neutral-850 rounded-xl">
            No se han registrado egresos o costos reales.
            {canEdit && (
              <>
                <br />
                Haz clic en &quot;+ Nuevo Costo&quot; para registrar el primero.
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-neutral-855 bg-neutral-950/25">
            <table className="w-full text-sm text-left text-neutral-400">
              <thead className="text-xs uppercase bg-neutral-900/60 text-neutral-400 border-b border-neutral-800 font-semibold tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-3.5">
                    Fecha
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Categoría
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Concepto
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Proveedor
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-center">
                    Ítem
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Valor
                  </th>
                  {canEdit && (
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/50">
                {costs.map((cost) => {
                  const associatedItem = items.find((i) => i.id === cost.item_id);
                  return (
                    <tr key={cost.id} className="hover:bg-neutral-900/10 transition-colors">
                      <td className="px-6 py-4 font-medium text-neutral-300">{cost.date}</td>
                      <td className="px-6 py-4">
                        <span className="bg-neutral-800 text-neutral-300 text-[10px] uppercase font-semibold px-2 py-1 rounded">
                          {getCategoryLabel(cost.category)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-neutral-200 font-medium">{cost.concept}</td>
                      <td className="px-6 py-4 text-neutral-400">{cost.provider || 'N/A'}</td>
                      <td className="px-6 py-4 text-center font-bold text-primary">
                        {associatedItem ? associatedItem.code : '-'}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-white">
                        {formatCurrency(cost.value)}
                      </td>
                      {canEdit && (
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditModal(cost)}
                              className="text-xs text-neutral-400 hover:text-white bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                            >
                              Editar
                            </button>
                            <button
                              onClick={() => handleDeleteCost(cost.id)}
                              className="text-xs text-red-500 hover:text-red-400 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/30 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-neutral-800 w-full max-w-lg rounded-xl shadow-2xl p-6 relative">
            <h3 className="text-lg font-semibold text-white mb-2">
              {editingCost ? 'Editar Registro de Costo' : 'Registrar Nuevo Costo'}
            </h3>
            <p className="text-xs text-neutral-400 mb-6">
              Ingresa los datos detallados del egreso.
            </p>

            <form onSubmit={handleSaveCost} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="costDate"
                    className="block text-xs text-neutral-300 font-medium mb-1.5"
                  >
                    Fecha *
                  </label>
                  <input
                    id="costDate"
                    type="date"
                    required
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costDate}
                    onChange={(e) => setCostDate(e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label
                    htmlFor="costCategory"
                    className="block text-xs text-neutral-300 font-medium mb-1.5"
                  >
                    Categoría *
                  </label>
                  <select
                    id="costCategory"
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costCategory}
                    onChange={(e) => setCostCategory(e.target.value as CostCategory)}
                    disabled={saving}
                  >
                    <option value="materiales">Materiales</option>
                    <option value="mano_obra">Mano de Obra</option>
                    <option value="equipos">Equipos</option>
                    <option value="transporte">Transporte</option>
                    <option value="seguridad_social">Seguridad Social</option>
                    <option value="administrativos">Administrativos</option>
                    <option value="otros">Otros</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="costConcept"
                  className="block text-xs text-neutral-300 font-medium mb-1.5"
                >
                  Concepto / Detalle *
                </label>
                <input
                  id="costConcept"
                  type="text"
                  required
                  placeholder="Ej: Compra de 50 sacos de cemento..."
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm"
                  value={costConcept}
                  onChange={(e) => setCostConcept(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="costValue"
                    className="block text-xs text-neutral-300 font-medium mb-1.5"
                  >
                    Valor (COP) *
                  </label>
                  <input
                    id="costValue"
                    type="number"
                    required
                    placeholder="1250000"
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costValue}
                    onChange={(e) => setCostValue(e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label
                    htmlFor="costProvider"
                    className="block text-xs text-neutral-300 font-medium mb-1.5"
                  >
                    Proveedor
                  </label>
                  <input
                    id="costProvider"
                    type="text"
                    placeholder="Ej: Cementos Argos"
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costProvider}
                    onChange={(e) => setCostProvider(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="costItemId"
                    className="block text-xs text-neutral-300 font-medium mb-1.5"
                  >
                    Asociar a Ítem de Obra (Opcional)
                  </label>
                  <select
                    id="costItemId"
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costItemId}
                    onChange={(e) => setCostItemId(e.target.value)}
                    disabled={saving}
                  >
                    <option value="">Ninguno</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.code} - {item.description}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="costSupportUrl"
                    className="block text-xs text-neutral-300 font-medium mb-1.5"
                  >
                    Soporte (URL)
                  </label>
                  <input
                    id="costSupportUrl"
                    type="url"
                    placeholder="Ej: https://gcs.com/soporte.pdf"
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costSupportUrl}
                    onChange={(e) => setCostSupportUrl(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="costObservations"
                  className="block text-xs text-neutral-300 font-medium mb-1.5"
                >
                  Observaciones
                </label>
                <textarea
                  id="costObservations"
                  rows={2}
                  placeholder="Comentarios adicionales..."
                  className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm resize-none"
                  value={costObservations}
                  onChange={(e) => setCostObservations(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="bg-neutral-800 text-neutral-200 hover:bg-neutral-700 font-semibold px-4 py-2 rounded-lg text-sm cursor-pointer border border-neutral-700"
                  disabled={saving}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-4 py-2 rounded-lg text-sm cursor-pointer shadow-md"
                >
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

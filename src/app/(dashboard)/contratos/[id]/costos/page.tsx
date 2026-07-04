'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CircleDollarSign,
  Layers,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
} from 'lucide-react';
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
import { suma } from '@/lib/finance';
import { Badge, Chip, Kpi, PageIntro, SectionCard } from '@/components/ui/primitives';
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

  // Calcular el Costo Real Acumulado (CRA) con precisión decimal (finance.ts)
  const cra = useMemo(() => {
    return suma(costs.map((c) => c.value)).toNumber();
  }, [costs]);

  const activeCategories = useMemo(() => new Set(costs.map((c) => c.category)).size, [costs]);
  const hasActiveFilters = Boolean(filterCategory || filterStartDate || filterEndDate);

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

  const filterInputClass =
    'h-10 w-full rounded-lg border border-border bg-input px-3 text-sm text-foreground outline-none focus:border-primary';

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-6">
      {/* Enlace para volver */}
      <Link
        href="/"
        className="flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver a Contratos
      </Link>

      <PageIntro
        chip="Control operacional"
        title="Costos"
        description={`${contract?.name ?? 'Contrato'} · Registro, validación y lectura financiera de egresos por categoría, proveedor e ítem de obra.`}
        meta={
          <>
            <Chip>
              {costs.length} movimiento{costs.length === 1 ? '' : 's'}
            </Chip>
            {hasActiveFilters && <Chip tone="info">Filtros activos</Chip>}
          </>
        }
      />

      {/* Notificaciones */}
      {success && (
        <div className="rounded-lg border border-primary/20 bg-status-ejecucion-bg p-4 text-sm text-status-ejecucion-text">
          {success}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-status-suspendido-text/30 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
          {error}
        </div>
      )}

      {/* KPIs */}
      <section className="grid gap-3 md:grid-cols-3">
        <Kpi
          icon={CircleDollarSign}
          label="Costo real acumulado"
          value={formatCurrency(cra)}
          helper={
            hasActiveFilters ? 'Suma de los egresos filtrados' : 'Total de egresos del contrato'
          }
        />
        <Kpi
          icon={ReceiptText}
          label="Movimientos"
          value={String(costs.length)}
          helper="Egresos registrados en la vista"
        />
        <Kpi
          icon={Layers}
          label="Categorías activas"
          value={String(activeCategories)}
          helper="De 7 categorías disponibles"
        />
      </section>

      {/* Toolbar de filtros */}
      <section className="rounded-lg border border-border bg-surface p-4">
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">Categoría</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={filterInputClass}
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
            <label className="mb-1.5 block text-xs font-medium text-muted">Desde</label>
            <input
              type="date"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              className={filterInputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">Hasta</label>
            <input
              type="date"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              className={filterInputClass}
            />
          </div>
          <button
            onClick={handleClearFilters}
            className="h-10 rounded-lg border border-border bg-surface-hover px-4 text-sm font-semibold text-muted transition-colors hover:text-foreground"
          >
            Limpiar filtros
          </button>
        </div>
      </section>

      {/* Registro de egresos */}
      <SectionCard
        title="Registro de egresos"
        subtitle={`${costs.length} movimiento${costs.length === 1 ? '' : 's'} en la vista`}
        action={
          canEdit ? (
            <button
              onClick={handleOpenCreateModal}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <Plus className="h-4 w-4" />
              Nuevo costo
            </button>
          ) : undefined
        }
      >
        {loading ? (
          <div className="h-64 animate-pulse bg-surface" />
        ) : costs.length === 0 ? (
          <div className="p-8 text-center text-sm text-subtle">
            No se han registrado egresos o costos reales.
            {canEdit && (
              <>
                <br />
                Haz clic en &quot;Nuevo costo&quot; para registrar el primero.
              </>
            )}
          </div>
        ) : (
          <>
            {/* Tabla — escritorio */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left text-sm text-muted">
                <thead className="border-b border-border bg-surface-hover text-xs uppercase text-subtle">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Fecha</th>
                    <th className="px-4 py-3 font-semibold">Categoría</th>
                    <th className="px-4 py-3 font-semibold">Concepto</th>
                    <th className="px-4 py-3 font-semibold">Proveedor</th>
                    <th className="px-4 py-3 text-center font-semibold">Ítem</th>
                    <th className="px-4 py-3 text-right font-semibold">Valor</th>
                    {canEdit && <th className="px-4 py-3 text-right font-semibold">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {costs.map((cost) => {
                    const associatedItem = items.find((i) => i.id === cost.item_id);
                    return (
                      <tr key={cost.id} className="transition-colors hover:bg-surface-hover">
                        <td className="px-4 py-3 tabular-nums">{cost.date}</td>
                        <td className="px-4 py-3">
                          <Badge>{getCategoryLabel(cost.category)}</Badge>
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{cost.concept}</td>
                        <td className="px-4 py-3">{cost.provider || '—'}</td>
                        <td className="px-4 py-3 text-center font-semibold text-primary">
                          {associatedItem ? associatedItem.code : '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-foreground">
                          {formatCurrency(cost.value)}
                        </td>
                        {canEdit && (
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleOpenEditModal(cost)}
                                title="Modificar costo"
                                className="rounded-lg border border-border bg-input p-2 text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteCost(cost.id)}
                                title="Eliminar costo"
                                className="rounded-lg border border-status-suspendido-text/20 bg-status-suspendido-bg p-2 text-status-suspendido-text transition-colors hover:border-status-suspendido-text/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t border-border bg-surface-hover">
                  <tr>
                    <td className="px-4 py-3 text-sm font-bold text-foreground" colSpan={5}>
                      Total {hasActiveFilters ? 'filtrado' : 'acumulado'}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold tabular-nums text-foreground">
                      {formatCurrency(cra)}
                    </td>
                    {canEdit && <td className="px-4 py-3" />}
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Tarjetas — móvil */}
            <div className="divide-y divide-border md:hidden">
              {costs.map((cost) => {
                const associatedItem = items.find((i) => i.id === cost.item_id);
                return (
                  <article key={cost.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{cost.concept}</p>
                        <p className="mt-1 text-xs text-muted">
                          {cost.date} · {getCategoryLabel(cost.category)}
                          {associatedItem ? ` · Ítem ${associatedItem.code}` : ''}
                        </p>
                      </div>
                      {canEdit && (
                        <div className="flex flex-none gap-2">
                          <button
                            onClick={() => handleOpenEditModal(cost)}
                            title="Modificar costo"
                            className="rounded-lg border border-border bg-input p-2 text-muted"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCost(cost.id)}
                            title="Eliminar costo"
                            className="rounded-lg border border-status-suspendido-text/20 bg-status-suspendido-bg p-2 text-status-suspendido-text"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-subtle">Proveedor</p>
                        <p className="mt-1 text-muted">{cost.provider || '—'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-subtle">Valor</p>
                        <p className="mt-1 font-bold tabular-nums text-foreground">
                          {formatCurrency(cost.value)}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
              <div className="flex items-center justify-between bg-surface-hover p-4 text-sm font-bold text-foreground">
                <span>Total {hasActiveFilters ? 'filtrado' : 'acumulado'}</span>
                <span className="tabular-nums">{formatCurrency(cra)}</span>
              </div>
            </div>
          </>
        )}
      </SectionCard>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border w-full max-w-lg rounded-xl shadow-2xl p-6 relative">
            <h3 className="text-lg font-semibold text-foreground mb-2">
              {editingCost ? 'Editar Registro de Costo' : 'Registrar Nuevo Costo'}
            </h3>
            <p className="text-xs text-muted mb-6">Ingresa los datos detallados del egreso.</p>

            <form onSubmit={handleSaveCost} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="costDate" className="block text-xs text-muted font-medium mb-1.5">
                    Fecha *
                  </label>
                  <input
                    id="costDate"
                    type="date"
                    required
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costDate}
                    onChange={(e) => setCostDate(e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label
                    htmlFor="costCategory"
                    className="block text-xs text-muted font-medium mb-1.5"
                  >
                    Categoría *
                  </label>
                  <select
                    id="costCategory"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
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
                  className="block text-xs text-muted font-medium mb-1.5"
                >
                  Concepto / Detalle *
                </label>
                <input
                  id="costConcept"
                  type="text"
                  required
                  placeholder="Ej: Compra de 50 sacos de cemento..."
                  className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                  value={costConcept}
                  onChange={(e) => setCostConcept(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="costValue"
                    className="block text-xs text-muted font-medium mb-1.5"
                  >
                    Valor (COP) *
                  </label>
                  <input
                    id="costValue"
                    type="number"
                    required
                    placeholder="1250000"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costValue}
                    onChange={(e) => setCostValue(e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label
                    htmlFor="costProvider"
                    className="block text-xs text-muted font-medium mb-1.5"
                  >
                    Proveedor
                  </label>
                  <input
                    id="costProvider"
                    type="text"
                    placeholder="Ej: Cementos Argos"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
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
                    className="block text-xs text-muted font-medium mb-1.5"
                  >
                    Asociar a Ítem de Obra (Opcional)
                  </label>
                  <select
                    id="costItemId"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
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
                    className="block text-xs text-muted font-medium mb-1.5"
                  >
                    Soporte (URL)
                  </label>
                  <input
                    id="costSupportUrl"
                    type="url"
                    placeholder="Ej: https://gcs.com/soporte.pdf"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={costSupportUrl}
                    onChange={(e) => setCostSupportUrl(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="costObservations"
                  className="block text-xs text-muted font-medium mb-1.5"
                >
                  Observaciones
                </label>
                <textarea
                  id="costObservations"
                  rows={2}
                  placeholder="Comentarios adicionales..."
                  className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm resize-none"
                  value={costObservations}
                  onChange={(e) => setCostObservations(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="bg-surface-hover text-muted hover:text-foreground font-semibold px-4 py-2 rounded-lg text-sm cursor-pointer border border-border"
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

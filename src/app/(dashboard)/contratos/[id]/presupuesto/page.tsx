'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { ArrowLeft, ListChecks, TriangleAlert, Upload, Wallet } from 'lucide-react';
import { Chip, Kpi, PageIntro } from '@/components/ui/primitives';
import Link from 'next/link';

import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getContractById, getContractMembers } from '@/services/contracts';
import { getItems, createItem, updateItem, deleteItem } from '@/services/items';
import { getCurrentUser } from '@/services/auth';
import { valorTotalItem, valorTotalPresupuesto, pesoPorcentual } from '@/lib/finance';
import { Contract, ContractItem } from '@/types/schema';
import ImportarPresupuestoModal from '@/components/presupuesto/ImportarPresupuestoModal';

export default function PresupuestoContratoPage() {
  const { id } = useParams() as { id: string };
  const supabase = useSupabaseBrowser();

  const [contract, setContract] = useState<Contract | null>(null);
  const [items, setItems] = useState<ContractItem[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Estados de Modal Form
  const [showModal, setShowModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ContractItem | null>(null);
  const [chapter, setChapter] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('m');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');

  const loadData = useCallback(async () => {
    try {
      const c = await getContractById(id, supabase);
      if (!c) {
        setError('El contrato solicitado no existe.');
        setLoading(false);
        return;
      }
      setContract(c);

      // Cargar items
      const itemsList = await getItems(id, supabase);
      setItems(itemsList);

      // Obtener miembros y validar permisos (director o residente)
      const members = await getContractMembers(id, supabase);
      const user = await getCurrentUser(supabase);
      if (user) {
        const membership = members.find((m) => m.user_id === user.id);
        setCanEdit(membership?.role === 'director' || membership?.role === 'residente');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar el presupuesto del contrato.');
    } finally {
      setLoading(false);
    }
  }, [id, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setChapter('');
    setItemCode('');
    setDescription('');
    setUnit('m');
    setQuantity('');
    setUnitPrice('');
    setError(null);
    setSuccess(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (item: ContractItem) => {
    setEditingItem(item);
    setChapter(item.chapter || '');
    setItemCode(item.code);
    setDescription(item.description);
    setUnit(item.unit);
    setQuantity(item.quantity.toString());
    setUnitPrice(item.unit_value.toString());
    setError(null);
    setSuccess(null);
    setShowModal(true);
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este ítem del presupuesto?')) return;
    setError(null);
    setSuccess(null);
    try {
      await deleteItem(id, itemId, supabase);
      setSuccess('Ítem de presupuesto eliminado exitosamente.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el ítem.');
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const qty = parseFloat(quantity);
    const price = parseFloat(unitPrice);

    if (!chapter.trim() || !itemCode.trim() || !description.trim() || !unit.trim()) {
      setError('Por favor, completa todos los campos.');
      setSaving(false);
      return;
    }

    if (isNaN(qty) || qty <= 0) {
      setError('La cantidad debe ser un número positivo.');
      setSaving(false);
      return;
    }

    if (isNaN(price) || price <= 0) {
      setError('El valor unitario debe ser un número positivo.');
      setSaving(false);
      return;
    }

    try {
      if (editingItem) {
        // Editar
        await updateItem(
          id,
          editingItem.id,
          {
            code: itemCode,
            description,
            unit,
            quantity: qty,
            unit_value: price,
            chapter: chapter.trim(),
          },
          supabase,
        );
        setSuccess('Ítem de presupuesto actualizado exitosamente.');
      } else {
        // Crear
        await createItem(
          id,
          {
            code: itemCode,
            description,
            unit,
            quantity: qty,
            unit_value: price,
            chapter: chapter.trim(),
          },
          supabase,
        );
        setSuccess('Ítem de presupuesto agregado exitosamente.');
      }
      setShowModal(false);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar el ítem.');
    } finally {
      setSaving(false);
    }
  };

  // Calcular el Valor Total del Presupuesto (VTP) con precisión decimal (finance.ts)
  const vtp = valorTotalPresupuesto(
    items.map((i) => ({ cantidad: i.quantity, valorUnitario: i.unit_value })),
  );
  const vtpNumber = vtp.toNumber();

  // Agrupar ítems por capítulo (preservando el orden de aparición)
  const groupedItems = items.reduce<Record<string, ContractItem[]>>((acc, item) => {
    const ch = item.chapter || 'General';
    (acc[ch] = acc[ch] || []).push(item);
    return acc;
  }, {});
  const chapters = Object.keys(groupedItems);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-6 py-8">
      {/* Enlace para volver */}
      <Link
        href="/"
        className="text-xs text-muted hover:text-primary mb-6 flex items-center gap-1.5 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver a Contratos
      </Link>

      {/* Cabecera y Resumen KPI */}
      <div className="mb-6 flex flex-col gap-6">
        <PageIntro
          chip="Base contractual"
          title="Presupuesto"
          description={`${contract?.name ?? 'Contrato'} · Capítulos, ítems, cantidades y pesos porcentuales del presupuesto contractual.`}
          meta={
            <Chip>
              {items.length} ítem{items.length === 1 ? '' : 's'} cargado
              {items.length === 1 ? '' : 's'}
            </Chip>
          }
        />

        {contract && (
          <section className="grid gap-3 md:grid-cols-3">
            <Kpi
              icon={Wallet}
              label="Presupuesto actual (VTP)"
              value={formatCurrency(vtpNumber)}
              helper="Calculado desde los ítems"
              tone={vtp.greaterThan(contract.initial_value) ? 'warning' : 'default'}
            />
            <Kpi
              icon={Wallet}
              label="Valor inicial contratado"
              value={formatCurrency(contract.initial_value)}
              helper="Referencia contractual"
            />
            <Kpi
              icon={ListChecks}
              label="Ítems de obra"
              value={String(items.length)}
              helper="Actividades del presupuesto"
            />
          </section>
        )}
      </div>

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

      {/* Alerta de Presupuesto Excedido */}
      {contract && vtp.greaterThan(contract.initial_value) && (
        <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-status-suspendido-text/30 text-status-suspendido-text text-sm flex items-start gap-2">
          <TriangleAlert className="w-5 h-5 shrink-0" />
          <div>
            <span className="font-semibold block">¡Presupuesto Excedido!</span>
            El valor total de los ítems de obra ({formatCurrency(vtpNumber)}) supera el valor
            inicial asignado del contrato ({formatCurrency(contract.initial_value)}).
          </div>
        </div>
      )}

      {/* Tabla de ítems */}
      <div className="bg-surface border border-border rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
          <h2 className="text-base font-semibold">Ítems de Presupuesto contractual</h2>
          {canEdit && (
            <div className="flex gap-2">
              <button
                onClick={() => setShowImportModal(true)}
                className="flex items-center gap-1.5 rounded-lg border border-border bg-input px-4 py-2 text-sm font-semibold text-muted transition-all hover:bg-surface-hover hover:text-foreground"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Importar desde Excel
              </button>
              <button
                onClick={handleOpenCreateModal}
                className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all text-sm cursor-pointer shadow-md"
              >
                + Nuevo Ítem
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="h-64 animate-pulse bg-surface rounded-xl" />
        ) : items.length === 0 ? (
          <div className="py-12 text-center text-sm text-subtle border border-dashed border-border rounded-xl">
            No se han cargado ítems en el presupuesto contractual.
            {canEdit && (
              <>
                <br />
                Haz clic en &quot;+ Nuevo Ítem&quot; para registrar el primero.
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full text-sm text-left text-muted">
              <thead className="text-xs uppercase bg-surface-hover text-muted border-b border-border font-semibold tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-3.5">
                    Código
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Descripción
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-center">
                    Unidad
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Cantidad
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    P. Unitario
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Total
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Peso (%)
                  </th>
                  {canEdit && (
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {chapters.map((ch) => (
                  <React.Fragment key={ch}>
                    <tr className="bg-surface-hover">
                      <td
                        colSpan={canEdit ? 8 : 7}
                        className="px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted"
                      >
                        {ch}
                      </td>
                    </tr>
                    {groupedItems[ch].map((item) => {
                      const totalVal = valorTotalItem(item.quantity, item.unit_value);
                      const weightPct = pesoPorcentual(totalVal, vtp);
                      return (
                        <tr key={item.id} className="hover:bg-surface-hover transition-colors">
                          <td className="px-6 py-4 font-semibold text-foreground">{item.code}</td>
                          <td
                            className="px-6 py-4 text-muted max-w-xs truncate"
                            title={item.description}
                          >
                            {item.description}
                          </td>
                          <td className="px-6 py-4 text-center">{item.unit}</td>
                          <td className="px-6 py-4 text-right font-medium">
                            {item.quantity.toLocaleString('es-CO')}
                          </td>
                          <td className="px-6 py-4 text-right text-muted">
                            {formatCurrency(item.unit_value)}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-foreground">
                            {formatCurrency(totalVal.toNumber())}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-primary">
                            {weightPct.toFixed(2)}%
                          </td>
                          {canEdit && (
                            <td className="px-6 py-4 text-right whitespace-nowrap">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => handleOpenEditModal(item)}
                                  className="text-xs text-muted hover:text-foreground bg-input border border-border hover:bg-surface-hover px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                                >
                                  Editar
                                </button>
                                <button
                                  onClick={() => handleDeleteItem(item.id)}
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
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Crear / Editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border w-full max-w-lg rounded-xl shadow-2xl p-6 relative">
            <h3 className="text-lg font-semibold text-foreground mb-2">
              {editingItem ? 'Editar Ítem' : 'Añadir Nuevo Ítem'}
            </h3>
            <p className="text-xs text-muted mb-6">Ingresa los datos del ítem del presupuesto.</p>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label htmlFor="chapter" className="block text-xs text-muted font-medium mb-1.5">
                  Capítulo *
                </label>
                <input
                  id="chapter"
                  type="text"
                  required
                  placeholder="Ej: Capítulo 1: Cimentación"
                  className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label htmlFor="itemCode" className="block text-xs text-muted font-medium mb-1.5">
                    Código del Ítem *
                  </label>
                  <input
                    id="itemCode"
                    type="text"
                    required
                    placeholder="Ej: 1.1.1"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={itemCode}
                    onChange={(e) => setItemCode(e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label htmlFor="unit" className="block text-xs text-muted font-medium mb-1.5">
                    Unidad *
                  </label>
                  <select
                    id="unit"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    disabled={saving}
                  >
                    <option value="m">m (Metro)</option>
                    <option value="m2">m² (Metro cuadrado)</option>
                    <option value="m3">m³ (Metro cúbico)</option>
                    <option value="kg">kg (Kilogramo)</option>
                    <option value="un">un (Unidad)</option>
                    <option value="gbl">gbl (Global)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="block text-xs text-muted font-medium mb-1.5"
                >
                  Descripción del Concepto *
                </label>
                <textarea
                  id="description"
                  rows={3}
                  required
                  placeholder="Ej: Excavación manual en material común..."
                  className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm resize-none"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="quantity" className="block text-xs text-muted font-medium mb-1.5">
                    Cantidad contratada *
                  </label>
                  <input
                    id="quantity"
                    type="number"
                    step="0.001"
                    required
                    placeholder="150"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label
                    htmlFor="unitPrice"
                    className="block text-xs text-muted font-medium mb-1.5"
                  >
                    Precio unitario contractual (COP) *
                  </label>
                  <input
                    id="unitPrice"
                    type="number"
                    required
                    placeholder="45000"
                    className="bg-input border border-border focus:border-primary text-foreground rounded-lg px-3 py-2 outline-none w-full text-sm"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="bg-surface-hover text-muted hover:bg-surface-hover font-semibold px-4 py-2 rounded-lg text-sm cursor-pointer border border-border"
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

      {showImportModal && (
        <ImportarPresupuestoModal
          contractId={id}
          onClose={() => setShowImportModal(false)}
          onImported={loadData}
        />
      )}
    </div>
  );
}

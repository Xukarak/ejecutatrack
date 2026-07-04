'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { TriangleAlert, Pencil, Trash2, Info } from 'lucide-react';
import { Callout, Chip, PageIntro } from '@/components/ui/primitives';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getContractById, getContractMembers } from '@/services/contracts';
import { getItems } from '@/services/items';
import { getProgressReports } from '@/services/progress';
import { getCurrentUser } from '@/services/auth';
import {
  getSubcontractors,
  createSubcontractor,
  updateSubcontractor,
  deleteSubcontractor,
  getPaymentCuts,
  createPaymentCut,
  updatePaymentCut,
  updatePaymentCutStatus,
  deletePaymentCut,
} from '@/services/subcontractors';
import { excedeCantidadEjecutada } from '@/lib/finance';
import {
  Contract,
  ContractItem,
  ProgressReport,
  Subcontractor,
  PaymentCut,
  PaymentCutStatus,
} from '@/types/schema';

const todayISO = () => new Date().toISOString().slice(0, 10);

const STATUS_LABEL: Record<PaymentCutStatus, string> = {
  pendiente: 'Pendiente',
  aprobado: 'Aprobado',
  pagado: 'Pagado',
  rechazado: 'Rechazado',
};

// Reutiliza los tokens de estado de contrato ya existentes (mismo significado semántico).
const STATUS_BADGE: Record<PaymentCutStatus, string> = {
  pendiente: 'bg-status-planificacion-bg text-status-planificacion-text',
  aprobado: 'bg-status-liquidado-bg text-status-liquidado-text',
  pagado: 'bg-status-ejecucion-bg text-status-ejecucion-text',
  rechazado: 'bg-status-suspendido-bg text-status-suspendido-text',
};

export default function SubcontratistasPage() {
  const { id } = useParams() as { id: string };
  const supabase = useSupabaseBrowser();

  const [contract, setContract] = useState<Contract | null>(null);
  const [items, setItems] = useState<ContractItem[]>([]);
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [subcontractors, setSubcontractors] = useState<Subcontractor[]>([]);
  const [cuts, setCuts] = useState<PaymentCut[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal: nuevo/editar subcontratista
  const [showSubModal, setShowSubModal] = useState(false);
  const [editingSub, setEditingSub] = useState<Subcontractor | null>(null);
  const [subName, setSubName] = useState('');
  const [subDoc, setSubDoc] = useState('');
  const [subPhone, setSubPhone] = useState('');
  const [subSpecialty, setSubSpecialty] = useState('');
  const [savingSub, setSavingSub] = useState(false);

  // Modal: nuevo/editar corte de cobro
  const [showCutModal, setShowCutModal] = useState(false);
  const [editingCut, setEditingCut] = useState<PaymentCut | null>(null);
  const [cutSubId, setCutSubId] = useState('');
  const [cutItemId, setCutItemId] = useState('');
  const [cutDate, setCutDate] = useState(todayISO());
  const [cutQuantity, setCutQuantity] = useState('');
  const [cutValue, setCutValue] = useState('');
  const [cutSsv, setCutSsv] = useState(false);
  const [savingCut, setSavingCut] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [c, itemsList, reportsList, subsList, cutsList, members, user] = await Promise.all([
        getContractById(id, supabase),
        getItems(id, supabase),
        getProgressReports(id, supabase),
        getSubcontractors(id, supabase),
        getPaymentCuts(id, supabase),
        getContractMembers(id, supabase),
        getCurrentUser(supabase),
      ]);

      if (!c) {
        setError('El contrato solicitado no existe.');
        setLoading(false);
        return;
      }

      setContract(c);
      setItems(itemsList);
      setReports(reportsList);
      setSubcontractors(subsList);
      setCuts(cutsList);

      if (user) {
        const membership = members.find((m) => m.user_id === user.id);
        setCanEdit(membership?.role === 'director' || membership?.role === 'residente');
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar subcontratistas y cortes de cobro.',
      );
    } finally {
      setLoading(false);
    }
  }, [id, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  // Cantidad ejecutada real acumulada por ítem (progress_reports)
  const executedByItem = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of reports) map[r.item_id] = (map[r.item_id] || 0) + r.quantity;
    return map;
  }, [reports]);

  // Cantidad confirmada (aprobado/pagado) por par subcontratista+ítem
  const confirmedByPair = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of cuts) {
      if (c.status === 'aprobado' || c.status === 'pagado') {
        const key = `${c.subcontractor_id}_${c.item_id}`;
        map[key] = (map[key] || 0) + c.quantity_claimed;
      }
    }
    return map;
  }, [cuts]);

  const isOverClaimed = (subId: string, itemId: string) => {
    const executed = executedByItem[itemId] || 0;
    const confirmed = confirmedByPair[`${subId}_${itemId}`] || 0;
    return excedeCantidadEjecutada(executed, [confirmed]);
  };

  // Un ítem de obra solo puede estar ligado a un subcontratista. Se determina por el
  // primer corte registrado para ese ítem (de cualquier estado, no solo confirmados).
  const itemOwnerSubId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of cuts) {
      if (!map[c.item_id]) map[c.item_id] = c.subcontractor_id;
    }
    return map;
  }, [cuts]);

  // En el formulario de nuevo corte, solo se ofrecen ítems libres o ya asignados
  // al subcontratista seleccionado.
  const availableItemsForCut = useMemo(
    () => items.filter((i) => !itemOwnerSubId[i.id] || itemOwnerSubId[i.id] === cutSubId),
    [items, itemOwnerSubId, cutSubId],
  );

  // Vista previa de sobre-cobro para el formulario de nuevo/editar corte
  const newCutWouldExceed = useMemo(() => {
    if (!cutSubId || !cutItemId) return false;
    const qty = parseFloat(cutQuantity);
    if (isNaN(qty) || qty <= 0) return false;
    const executed = executedByItem[cutItemId] || 0;
    const confirmed = confirmedByPair[`${cutSubId}_${cutItemId}`] || 0;
    // Al editar un corte ya confirmado, se descuenta su propia cantidad del acumulado
    // para no contarla dos veces.
    const propia =
      editingCut &&
      (editingCut.status === 'aprobado' || editingCut.status === 'pagado') &&
      editingCut.subcontractor_id === cutSubId &&
      editingCut.item_id === cutItemId
        ? editingCut.quantity_claimed
        : 0;
    return excedeCantidadEjecutada(executed, [confirmed, -propia], qty);
  }, [cutSubId, cutItemId, cutQuantity, executedByItem, confirmedByPair, editingCut]);

  const getSubName = (subId: string) => subcontractors.find((s) => s.id === subId)?.name ?? '—';
  const getItemLabel = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    return item ? `${item.code} — ${item.description}` : '—';
  };

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);

  const handleOpenSubModal = () => {
    setEditingSub(null);
    setSubName('');
    setSubDoc('');
    setSubPhone('');
    setSubSpecialty('');
    setError(null);
    setSuccess(null);
    setShowSubModal(true);
  };

  const handleOpenEditSubModal = (s: Subcontractor) => {
    setEditingSub(s);
    setSubName(s.name);
    setSubDoc(s.document_id);
    setSubPhone(s.phone ?? '');
    setSubSpecialty(s.specialty ?? '');
    setError(null);
    setSuccess(null);
    setShowSubModal(true);
  };

  const handleDeleteSubcontractor = async (s: Subcontractor) => {
    if (
      !window.confirm(`¿Eliminar al subcontratista "${s.name}"? Esta acción no se puede deshacer.`)
    )
      return;
    setError(null);
    setSuccess(null);
    try {
      await deleteSubcontractor(s.id, supabase);
      setSuccess('Subcontratista eliminado correctamente.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el subcontratista.');
    }
  };

  const handleSaveSubcontractor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSub(true);
    setError(null);
    setSuccess(null);

    if (!subName.trim() || !subDoc.trim()) {
      setError('El nombre y el documento (NIT/Cédula) son obligatorios.');
      setSavingSub(false);
      return;
    }

    try {
      const payload = {
        name: subName.trim(),
        document_id: subDoc.trim(),
        phone: subPhone.trim() || null,
        specialty: subSpecialty.trim() || null,
      };
      if (editingSub) {
        await updateSubcontractor(editingSub.id, payload, supabase);
        setSuccess('Subcontratista actualizado exitosamente.');
      } else {
        await createSubcontractor(id, payload, supabase);
        setSuccess('Subcontratista registrado exitosamente.');
      }
      setShowSubModal(false);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar el subcontratista.');
    } finally {
      setSavingSub(false);
    }
  };

  const handleOpenCutModal = () => {
    setEditingCut(null);
    setCutSubId('');
    setCutItemId('');
    setCutDate(todayISO());
    setCutQuantity('');
    setCutValue('');
    setCutSsv(false);
    setError(null);
    setSuccess(null);
    setShowCutModal(true);
  };

  const handleOpenEditCutModal = (cut: PaymentCut) => {
    setEditingCut(cut);
    setCutSubId(cut.subcontractor_id);
    setCutItemId(cut.item_id);
    setCutDate(cut.cut_date);
    setCutQuantity(cut.quantity_claimed.toString());
    setCutValue(cut.value_to_pay.toString());
    setCutSsv(cut.social_security_verified);
    setError(null);
    setSuccess(null);
    setShowCutModal(true);
  };

  const handleDeleteCut = async (cut: PaymentCut) => {
    if (
      !window.confirm(
        `¿Eliminar el corte de "${getSubName(cut.subcontractor_id)}" del ${cut.cut_date} (estado: ${STATUS_LABEL[cut.status]})?`,
      )
    )
      return;
    setError(null);
    setSuccess(null);
    try {
      await deletePaymentCut(cut, supabase);
      setSuccess('Corte de cobro eliminado correctamente.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el corte.');
    }
  };

  const handleSaveCut = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCut(true);
    setError(null);
    setSuccess(null);

    const qty = parseFloat(cutQuantity);
    const val = parseFloat(cutValue);

    if (!cutSubId || !cutItemId) {
      setError('Selecciona el subcontratista y el ítem de obra.');
      setSavingCut(false);
      return;
    }
    const currentOwner = itemOwnerSubId[cutItemId];
    if (currentOwner && currentOwner !== cutSubId) {
      setError(
        `Este ítem ya está asociado al subcontratista "${getSubName(currentOwner)}". Un ítem de obra solo puede tener un subcontratista asignado.`,
      );
      setSavingCut(false);
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      setError('La cantidad que cobra debe ser un número positivo.');
      setSavingCut(false);
      return;
    }
    if (isNaN(val) || val < 0) {
      setError('El valor a pagar debe ser un número positivo o cero.');
      setSavingCut(false);
      return;
    }

    try {
      if (editingCut) {
        await updatePaymentCut(
          editingCut.id,
          {
            cut_date: cutDate,
            quantity_claimed: qty,
            value_to_pay: val,
            social_security_verified: cutSsv,
          },
          supabase,
        );
        setSuccess('Corte de cobro actualizado exitosamente.');
      } else {
        await createPaymentCut(
          {
            subcontractor_id: cutSubId,
            item_id: cutItemId,
            cut_date: cutDate,
            quantity_claimed: qty,
            value_to_pay: val,
            social_security_verified: cutSsv,
          },
          supabase,
        );
        setSuccess('Corte de cobro registrado exitosamente.');
      }
      setShowCutModal(false);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar el corte de cobro.');
    } finally {
      setSavingCut(false);
    }
  };

  const handleToggleSsv = async (cut: PaymentCut) => {
    setError(null);
    try {
      await updatePaymentCut(
        cut.id,
        { social_security_verified: !cut.social_security_verified },
        supabase,
      );
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al actualizar la verificación.');
    }
  };

  const handleStatusChange = async (cut: PaymentCut, newStatus: PaymentCutStatus) => {
    setError(null);
    setSuccess(null);
    try {
      await updatePaymentCutStatus(cut, newStatus, supabase);
      setSuccess(`Corte actualizado a "${STATUS_LABEL[newStatus]}".`);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cambiar el estado del corte.');
    }
  };

  const inputClass =
    'bg-input border border-border focus:border-primary focus:ring-1 focus:ring-primary text-foreground placeholder-subtle rounded-lg px-3 py-2 outline-none w-full transition-all duration-200 text-sm';

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-6 py-8">
      <Link
        href="/"
        className="mb-6 flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-primary"
      >
        ← Volver a Contratos
      </Link>

      <div className="mb-6 flex flex-col gap-6">
        <PageIntro
          chip="Control de pagos"
          title="Subcontratistas"
          description={`${contract?.name ?? 'Contrato'} · Fichas, actas de cobro parcial, verificación de seguridad social y alertas de sobre-cobro.`}
          meta={
            <>
              <Chip>
                {subcontractors.length} subcontratista{subcontractors.length === 1 ? '' : 's'}
              </Chip>
              <Chip>
                {cuts.length} corte{cuts.length === 1 ? '' : 's'}
              </Chip>
            </>
          }
        />

        <Callout tone="ok" title="Regla activa: un ítem, un subcontratista" icon={Info}>
          Cada ítem de obra solo puede asignarse a un subcontratista. El formulario de corte oculta
          los ítems ya tomados por otro, y no se puede aprobar ni pagar sin la seguridad social
          verificada.
        </Callout>
      </div>

      {success && (
        <div className="mb-6 rounded-lg border border-primary/20 bg-status-ejecucion-bg p-4 text-sm text-status-ejecucion-text">
          {success}
        </div>
      )}
      {error && (
        <div className="mb-6 rounded-lg border border-red-500/20 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />
      ) : (
        <div className="flex flex-col gap-8">
          {/* Subcontratistas */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
              <h2 className="text-base font-semibold">Subcontratistas</h2>
              {canEdit && (
                <button
                  onClick={handleOpenSubModal}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary-hover"
                >
                  + Nuevo Subcontratista
                </button>
              )}
            </div>

            {subcontractors.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-subtle">
                No hay subcontratistas registrados para este contrato.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-muted">
                  <thead className="border-b border-border bg-surface-hover text-xs font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">Documento</th>
                      <th className="px-4 py-3">Especialidad</th>
                      <th className="px-4 py-3">Teléfono</th>
                      {canEdit && <th className="px-4 py-3 text-right">Acciones</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {subcontractors.map((s) => (
                      <tr key={s.id} className="transition-colors hover:bg-surface-hover">
                        <td className="px-4 py-3 font-semibold text-foreground">{s.name}</td>
                        <td className="px-4 py-3">{s.document_id}</td>
                        <td className="px-4 py-3">{s.specialty || '—'}</td>
                        <td className="px-4 py-3">{s.phone || '—'}</td>
                        {canEdit && (
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleOpenEditSubModal(s)}
                                title="Modificar subcontratista"
                                className="flex items-center gap-1.5 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-muted transition-all hover:bg-surface-hover hover:text-foreground"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                Modificar
                              </button>
                              <button
                                onClick={() => handleDeleteSubcontractor(s)}
                                title="Eliminar subcontratista"
                                className="flex items-center gap-1.5 rounded-lg border border-status-suspendido-text/20 bg-status-suspendido-bg px-2.5 py-1.5 text-xs text-status-suspendido-text transition-all hover:border-status-suspendido-text/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Eliminar
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Cortes de Cobro */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
              <h2 className="text-base font-semibold">Cortes de Cobro</h2>
              {canEdit && subcontractors.length > 0 && items.length > 0 && (
                <button
                  onClick={handleOpenCutModal}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary-hover"
                >
                  + Nuevo Corte
                </button>
              )}
            </div>

            {cuts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-subtle">
                No hay cortes de cobro registrados.
                {canEdit && subcontractors.length === 0 && (
                  <>
                    <br />
                    Primero registra un subcontratista.
                  </>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-muted">
                  <thead className="border-b border-border bg-surface-hover text-xs font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Subcontratista</th>
                      <th className="px-4 py-3">Ítem</th>
                      <th className="px-4 py-3">Fecha</th>
                      <th className="px-4 py-3 text-right">Cantidad</th>
                      <th className="px-4 py-3 text-right">Valor</th>
                      <th className="px-4 py-3 text-center">S.S.</th>
                      <th className="px-4 py-3">Estado</th>
                      {canEdit && <th className="px-4 py-3 text-right">Acciones</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {cuts.map((cut) => {
                      const overClaimed = isOverClaimed(cut.subcontractor_id, cut.item_id);
                      return (
                        <tr key={cut.id} className="transition-colors hover:bg-surface-hover">
                          <td className="px-4 py-3 font-semibold text-foreground">
                            {getSubName(cut.subcontractor_id)}
                          </td>
                          <td
                            className="max-w-[220px] truncate px-4 py-3"
                            title={getItemLabel(cut.item_id)}
                          >
                            {getItemLabel(cut.item_id)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">{cut.cut_date}</td>
                          <td className="px-4 py-3 text-right">
                            {cut.quantity_claimed.toLocaleString('es-CO')}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-foreground">
                            {formatCurrency(cut.value_to_pay)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={cut.social_security_verified}
                              onChange={() => handleToggleSsv(cut)}
                              disabled={!canEdit}
                              title="Seguridad social al día"
                              className="h-4 w-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1.5">
                              {canEdit ? (
                                <select
                                  value={cut.status}
                                  onChange={(e) =>
                                    handleStatusChange(cut, e.target.value as PaymentCutStatus)
                                  }
                                  className={`rounded-full border-0 px-2.5 py-1 text-xs font-semibold capitalize outline-none ${STATUS_BADGE[cut.status]}`}
                                >
                                  {(Object.keys(STATUS_LABEL) as PaymentCutStatus[]).map((s) => (
                                    <option key={s} value={s}>
                                      {STATUS_LABEL[s]}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span
                                  className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[cut.status]}`}
                                >
                                  {STATUS_LABEL[cut.status]}
                                </span>
                              )}
                              {overClaimed && (
                                <span className="flex items-center gap-1 text-[10px] font-semibold text-status-alerta-text">
                                  <TriangleAlert className="h-3 w-3 flex-none" aria-hidden="true" />
                                  Sobre-cobro vs. avance real
                                </span>
                              )}
                            </div>
                          </td>
                          {canEdit && (
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => handleOpenEditCutModal(cut)}
                                  title="Modificar corte"
                                  className="flex items-center gap-1.5 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-muted transition-all hover:bg-surface-hover hover:text-foreground"
                                >
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                  Modificar
                                </button>
                                <button
                                  onClick={() => handleDeleteCut(cut)}
                                  title="Eliminar corte"
                                  className="flex items-center gap-1.5 rounded-lg border border-status-suspendido-text/20 bg-status-suspendido-bg px-2.5 py-1.5 text-xs text-status-suspendido-text transition-all hover:border-status-suspendido-text/40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
          </section>
        </div>
      )}

      {/* Modal: Nuevo Subcontratista */}
      {showSubModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-2xl">
            <h3 className="mb-2 text-lg font-semibold text-foreground">
              {editingSub ? 'Modificar Subcontratista' : 'Nuevo Subcontratista'}
            </h3>
            <p className="mb-6 text-xs text-muted">
              Ficha del subcontratista, maestro o empresa de alquiler.
            </p>
            <form onSubmit={handleSaveSubcontractor} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">
                  Nombre o Razón Social *
                </label>
                <input
                  type="text"
                  required
                  className={inputClass}
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  disabled={savingSub}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">
                  NIT / Cédula *
                </label>
                <input
                  type="text"
                  required
                  className={inputClass}
                  value={subDoc}
                  onChange={(e) => setSubDoc(e.target.value)}
                  disabled={savingSub}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted">
                    Especialidad
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Estructuras"
                    className={inputClass}
                    value={subSpecialty}
                    onChange={(e) => setSubSpecialty(e.target.value)}
                    disabled={savingSub}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted">Teléfono</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={subPhone}
                    onChange={(e) => setSubPhone(e.target.value)}
                    disabled={savingSub}
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowSubModal(false)}
                  disabled={savingSub}
                  className="rounded-lg border border-border bg-surface-hover px-4 py-2 text-sm font-semibold text-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingSub}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md disabled:opacity-50"
                >
                  {savingSub ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Nuevo Corte de Cobro */}
      {showCutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-2xl">
            <h3 className="mb-2 text-lg font-semibold text-foreground">
              {editingCut ? 'Modificar Corte de Cobro' : 'Nuevo Corte de Cobro'}
            </h3>
            <p className="mb-6 text-xs text-muted">
              {editingCut
                ? 'Puedes ajustar cantidad, valor, fecha y seguridad social. El subcontratista y el ítem no se reasignan.'
                : 'Acta de cobro parcial de un subcontratista sobre un ítem de obra.'}
            </p>
            <form onSubmit={handleSaveCut} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">
                  Subcontratista *
                </label>
                <select
                  required
                  className={inputClass}
                  value={cutSubId}
                  onChange={(e) => {
                    const newSubId = e.target.value;
                    setCutSubId(newSubId);
                    // Si el ítem ya elegido pertenece a otro subcontratista, se limpia.
                    const owner = itemOwnerSubId[cutItemId];
                    if (owner && owner !== newSubId) setCutItemId('');
                  }}
                  disabled={savingCut || !!editingCut}
                >
                  <option value="">Selecciona…</option>
                  {subcontractors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">
                  Ítem de obra *
                </label>
                <select
                  required
                  className={inputClass}
                  value={cutItemId}
                  onChange={(e) => setCutItemId(e.target.value)}
                  disabled={savingCut || !!editingCut}
                >
                  <option value="">Selecciona…</option>
                  {availableItemsForCut.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.code} — {i.description}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-subtle">
                  Un ítem de obra solo puede estar ligado a un subcontratista; los ya asignados a
                  otro no aparecen en esta lista.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted">
                    Cantidad que cobra *
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    className={inputClass}
                    value={cutQuantity}
                    onChange={(e) => setCutQuantity(e.target.value)}
                    disabled={savingCut}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted">
                    Valor a pagar (COP) *
                  </label>
                  <input
                    type="number"
                    required
                    className={inputClass}
                    value={cutValue}
                    onChange={(e) => setCutValue(e.target.value)}
                    disabled={savingCut}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">
                  Fecha del corte *
                </label>
                <input
                  type="date"
                  required
                  className={inputClass}
                  value={cutDate}
                  onChange={(e) => setCutDate(e.target.value)}
                  disabled={savingCut}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={cutSsv}
                  onChange={(e) => setCutSsv(e.target.checked)}
                  disabled={savingCut}
                  className="h-4 w-4 cursor-pointer accent-primary"
                />
                El subcontratista presentó la planilla de seguridad social al día.
              </label>

              {newCutWouldExceed && (
                <div className="flex items-center gap-2 rounded-lg border border-status-alerta-text/30 bg-status-alerta-bg p-3 text-xs font-medium text-status-alerta-text">
                  <TriangleAlert className="h-4 w-4 flex-none" aria-hidden="true" />
                  Esta cantidad, sumada a lo ya confirmado, supera el avance físico real ejecutado
                  para este ítem.
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowCutModal(false)}
                  disabled={savingCut}
                  className="rounded-lg border border-border bg-surface-hover px-4 py-2 text-sm font-semibold text-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCut}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md disabled:opacity-50"
                >
                  {savingCut ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

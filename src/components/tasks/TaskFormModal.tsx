'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getContractMembers } from '@/services/contracts';
import { getProfilesByIds } from '@/services/auth';
import { createTask, updateTask } from '@/services/tasks';
import { Profile, Task } from '@/types/schema';

export interface ContractOption {
  id: string;
  name: string;
}

export default function TaskFormModal({
  contracts,
  editingTask,
  onClose,
  onSaved,
}: {
  contracts: ContractOption[];
  editingTask: Task | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const supabase = useSupabaseBrowser();

  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [description, setDescription] = useState(editingTask?.description ?? '');
  const [contractId, setContractId] = useState(editingTask?.contract_id ?? '');
  const [assigneeId, setAssigneeId] = useState(editingTask?.assignee_id ?? '');
  const [dueDate, setDueDate] = useState(editingTask?.due_date ?? '');
  const [members, setMembers] = useState<Profile[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMembers = useCallback(
    async (targetContractId: string) => {
      if (!targetContractId) {
        setMembers([]);
        return;
      }
      setLoadingMembers(true);
      try {
        const contractMembers = await getContractMembers(targetContractId, supabase);
        const profiles = await getProfilesByIds(
          contractMembers.map((m) => m.user_id),
          supabase,
        );
        setMembers(profiles);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error al cargar los miembros del contrato.');
      } finally {
        setLoadingMembers(false);
      }
    },
    [supabase],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMembers(contractId);
  }, [contractId, loadMembers]);

  const handleContractChange = (newContractId: string) => {
    setContractId(newContractId);
    setAssigneeId(''); // el responsable depende del contrato elegido
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    if (!title.trim()) {
      setError('El título es obligatorio.');
      setSaving(false);
      return;
    }
    if (!editingTask && !contractId) {
      setError('Selecciona el contrato al que pertenece la tarea.');
      setSaving(false);
      return;
    }

    try {
      if (editingTask) {
        await updateTask(
          editingTask.id,
          {
            title: title.trim(),
            description: description.trim() || null,
            assignee_id: assigneeId || null,
            due_date: dueDate || null,
          },
          supabase,
        );
      } else {
        await createTask(
          {
            contract_id: contractId,
            title: title.trim(),
            description: description.trim() || null,
            assignee_id: assigneeId || null,
            due_date: dueDate || null,
          },
          supabase,
        );
      }
      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar la tarea.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-2xl">
        <h3 className="mb-6 text-lg font-semibold text-foreground">
          {editingTask ? 'Editar tarea' : 'Nueva tarea'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="taskTitle" className="mb-1.5 block text-xs font-medium text-muted">
              Título *
            </label>
            <input
              id="taskTitle"
              type="text"
              className={inputClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={saving}
            />
          </div>

          <div>
            <label
              htmlFor="taskDescription"
              className="mb-1.5 block text-xs font-medium text-muted"
            >
              Descripción
            </label>
            <textarea
              id="taskDescription"
              rows={2}
              className={`${inputClass} resize-none`}
              value={description ?? ''}
              onChange={(e) => setDescription(e.target.value)}
              disabled={saving}
            />
          </div>

          <div>
            <label htmlFor="taskContract" className="mb-1.5 block text-xs font-medium text-muted">
              Proyecto *
            </label>
            <select
              id="taskContract"
              className={inputClass}
              value={contractId}
              onChange={(e) => handleContractChange(e.target.value)}
              disabled={saving || !!editingTask}
            >
              <option value="">Selecciona…</option>
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {editingTask && (
              <p className="mt-1 text-[11px] text-subtle">
                El proyecto de una tarea no se reasigna.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="taskAssignee" className="mb-1.5 block text-xs font-medium text-muted">
                Responsable
              </label>
              <select
                id="taskAssignee"
                className={inputClass}
                value={assigneeId ?? ''}
                onChange={(e) => setAssigneeId(e.target.value)}
                disabled={saving || loadingMembers || !contractId}
              >
                <option value="">Sin asignar</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="taskDueDate" className="mb-1.5 block text-xs font-medium text-muted">
                Fecha límite
              </label>
              <input
                id="taskDueDate"
                type="date"
                className={inputClass}
                value={dueDate ?? ''}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={saving}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/20 bg-status-suspendido-bg p-3 text-xs text-status-suspendido-text">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-border bg-surface-hover px-4 py-2 text-sm font-semibold text-muted"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md disabled:opacity-50"
            >
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

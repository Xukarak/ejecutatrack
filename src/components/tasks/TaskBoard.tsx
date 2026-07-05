'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ListTodo, Plus } from 'lucide-react';
import { PageIntro } from '@/components/ui/primitives';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getTasks, updateTaskStatus, deleteTask } from '@/services/tasks';
import { getProfilesByIds } from '@/services/auth';
import {
  deriveAvailableMonths,
  deriveAvailableWeeks,
  filterTasksByPeriod,
} from '@/lib/taskFilters';
import { Profile, Task, TaskStatus } from '@/types/schema';
import TaskColumn from './TaskColumn';
import TaskFormModal, { type ContractOption } from './TaskFormModal';

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'pendiente', label: 'Pendiente' },
  { status: 'en_progreso', label: 'En Progreso' },
  { status: 'bloqueada', label: 'Bloqueada' },
  { status: 'cerrada', label: 'Cerrada' },
];

const formatMonthLabel = (yearMonth: string) => {
  const [y, m] = yearMonth.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
};

const formatWeekLabel = (mondayISO: string) => {
  const start = new Date(mondayISO + 'T00:00:00');
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  return `Semana del ${fmt(start)} al ${fmt(end)}`;
};

export default function TaskBoard({ contracts }: { contracts: ContractOption[] }) {
  const supabase = useSupabaseBrowser();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [profilesById, setProfilesById] = useState<Record<string, Profile>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [mobileTab, setMobileTab] = useState<TaskStatus>('pendiente');

  const [filterContract, setFilterContract] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterWeek, setFilterWeek] = useState('');

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const taskList = await getTasks(supabase);
      setTasks(taskList);

      const assigneeIds = Array.from(
        new Set(taskList.map((t) => t.assignee_id).filter((v): v is string => !!v)),
      );
      const profiles = await getProfilesByIds(assigneeIds, supabase);
      setProfilesById(Object.fromEntries(profiles.map((p) => [p.id, p])));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar el tablero de tareas.');
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const contractNameById = useMemo(
    () => Object.fromEntries(contracts.map((c) => [c.id, c.name])),
    [contracts],
  );
  const getContractName = useCallback(
    (contractId: string) => contractNameById[contractId] ?? '—',
    [contractNameById],
  );
  const getAssigneeName = useCallback(
    (assigneeId?: string | null) =>
      assigneeId ? (profilesById[assigneeId]?.full_name ?? '—') : 'Sin asignar',
    [profilesById],
  );

  const availableMonths = useMemo(
    () => deriveAvailableMonths(tasks.map((t) => t.due_date)),
    [tasks],
  );
  const availableWeeks = useMemo(() => deriveAvailableWeeks(tasks.map((t) => t.due_date)), [tasks]);

  const filteredTasks = useMemo(
    () =>
      filterTasksByPeriod(tasks, {
        contractId: filterContract || undefined,
        month: filterMonth || undefined,
        week: filterMonth ? undefined : filterWeek || undefined,
      }),
    [tasks, filterContract, filterMonth, filterWeek],
  );

  const tasksByStatus = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      pendiente: [],
      en_progreso: [],
      bloqueada: [],
      cerrada: [],
    };
    for (const t of filteredTasks) map[t.status].push(t);
    return map;
  }, [filteredTasks]);

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    setError(null);
    try {
      await updateTaskStatus(taskId, status, supabase);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al actualizar el estado de la tarea.');
    }
  };

  const handleDelete = async (task: Task) => {
    if (!window.confirm(`¿Eliminar la tarea "${task.title}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    setError(null);
    try {
      await deleteTask(task.id, supabase);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar la tarea.');
    }
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const handleCreate = () => {
    setEditingTask(null);
    setShowForm(true);
  };

  const handleSaved = () => {
    setShowForm(false);
    loadData();
  };

  if (contracts.length === 0) return null;

  return (
    <section className="flex flex-col gap-6">
      <PageIntro
        chip="Coordinación de equipo"
        title="Tablero de tareas"
        description="Pendientes, en progreso y cerrados de todos tus proyectos, en un solo lugar."
        icon={ListTodo}
        meta={
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nueva tarea
          </button>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
          {error}
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-wrap gap-3">
        <select
          value={filterContract}
          onChange={(e) => setFilterContract(e.target.value)}
          className="rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
        >
          <option value="">Todos los proyectos</option>
          {contracts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={filterMonth}
          onChange={(e) => {
            setFilterMonth(e.target.value);
            if (e.target.value) setFilterWeek('');
          }}
          className="rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
        >
          <option value="">Todos los meses</option>
          {availableMonths.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>
        <select
          value={filterWeek}
          onChange={(e) => {
            setFilterWeek(e.target.value);
            if (e.target.value) setFilterMonth('');
          }}
          className="rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
        >
          <option value="">Todas las semanas</option>
          {availableWeeks.map((w) => (
            <option key={w} value={w}>
              {formatWeekLabel(w)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {COLUMNS.map((col) => (
            <div
              key={col.status}
              className="h-64 animate-pulse rounded-xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-subtle">
          No tienes tareas — crea la primera con el botón &quot;Nueva tarea&quot;.
        </div>
      ) : (
        <>
          {/* Tabs de estado (solo móvil) */}
          <div className="flex gap-2 overflow-x-auto border-b border-border pb-2 md:hidden">
            {COLUMNS.map((col) => (
              <button
                key={col.status}
                onClick={() => setMobileTab(col.status)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  mobileTab === col.status
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-surface-hover text-muted'
                }`}
              >
                {col.label} ({tasksByStatus[col.status].length})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {COLUMNS.map((col) => (
              <div
                key={col.status}
                className={mobileTab === col.status ? 'block' : 'hidden md:block'}
              >
                <TaskColumn
                  label={col.label}
                  tasks={tasksByStatus[col.status]}
                  getContractName={getContractName}
                  getAssigneeName={getAssigneeName}
                  onStatusChange={handleStatusChange}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {showForm && (
        <TaskFormModal
          contracts={contracts}
          editingTask={editingTask}
          onClose={() => setShowForm(false)}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}

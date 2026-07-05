'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/primitives';
import { Task, TaskStatus } from '@/types/schema';

export const STATUS_LABEL: Record<TaskStatus, string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En Progreso',
  bloqueada: 'Bloqueada',
  cerrada: 'Cerrada',
};

const STATUS_TONE: Record<TaskStatus, BadgeTone> = {
  pendiente: 'neutral',
  en_progreso: 'info',
  bloqueada: 'warn',
  cerrada: 'ok',
};

const formatDueDate = (dueDate?: string | null) => {
  if (!dueDate) return 'Sin fecha';
  return new Date(dueDate + 'T00:00:00').toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
  });
};

export default function TaskCard({
  task,
  contractName,
  assigneeName,
  onStatusChange,
  onEdit,
  onDelete,
}: {
  task: Task;
  contractName: string;
  assigneeName: string;
  onStatusChange: (status: TaskStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-semibold text-foreground" title={task.title}>
          {task.title}
        </p>
        <Badge tone={STATUS_TONE[task.status]}>{STATUS_LABEL[task.status]}</Badge>
      </div>

      {task.description && (
        <p className="line-clamp-2 text-xs text-muted" title={task.description}>
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-subtle">
        <span className="truncate rounded-full border border-border bg-surface-hover px-2 py-0.5">
          {contractName}
        </span>
        <span>{assigneeName}</span>
        <span>·</span>
        <span>{formatDueDate(task.due_date)}</span>
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 border-t border-border pt-2">
        <select
          value={task.status}
          onChange={(e) => onStatusChange(e.target.value as TaskStatus)}
          className="rounded-lg border border-border bg-input px-2 py-1 text-[11px] text-foreground outline-none focus:border-primary"
          aria-label={`Cambiar estado de "${task.title}"`}
        >
          {(Object.keys(STATUS_LABEL) as TaskStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <div className="flex gap-1.5">
          <button
            onClick={onEdit}
            title="Editar tarea"
            className="rounded-lg border border-border bg-input p-1.5 text-muted transition-all hover:bg-surface-hover hover:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            onClick={onDelete}
            title="Eliminar tarea"
            className="rounded-lg border border-status-suspendido-text/20 bg-status-suspendido-bg p-1.5 text-status-suspendido-text transition-all hover:border-status-suspendido-text/40"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

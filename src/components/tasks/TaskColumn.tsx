'use client';

import { Task, TaskStatus } from '@/types/schema';
import TaskCard from './TaskCard';

export default function TaskColumn({
  label,
  tasks,
  getContractName,
  getAssigneeName,
  onStatusChange,
  onEdit,
  onDelete,
}: {
  label: string;
  tasks: Task[];
  getContractName: (contractId: string) => string;
  getAssigneeName: (assigneeId?: string | null) => string;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface-hover/40 p-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</h3>
        <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-subtle">
          {tasks.length}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {tasks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-subtle">
            Sin tareas
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              contractName={getContractName(task.contract_id)}
              assigneeName={getAssigneeName(task.assignee_id)}
              onStatusChange={(status) => onStatusChange(task.id, status)}
              onEdit={() => onEdit(task)}
              onDelete={() => onDelete(task)}
            />
          ))
        )}
      </div>
    </div>
  );
}

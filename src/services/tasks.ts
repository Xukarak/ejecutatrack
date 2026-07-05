import type { SupabaseClient } from '@supabase/supabase-js';
import { Task, TaskStatus } from '@/types/schema';

/**
 * Tareas libres por contrato (Hito 9 — docs/specs/tasks.spec.md). getTasks no filtra por
 * contrato: RLS (is_contract_member) ya restringe el resultado a los contratos del usuario,
 * mismo patrón que getContracts(client) en services/contracts.ts.
 */
export async function getTasks(client: SupabaseClient): Promise<Task[]> {
  const { data, error } = await client
    .from('tasks')
    .select('*')
    .order('due_date', { ascending: true, nullsFirst: false });

  if (error) throw new Error(error.message);
  return data as Task[];
}

export async function getTasksByContract(
  contractId: string,
  client: SupabaseClient,
): Promise<Task[]> {
  const { data, error } = await client
    .from('tasks')
    .select('*')
    .eq('contract_id', contractId)
    .order('due_date', { ascending: true, nullsFirst: false });

  if (error) throw new Error(error.message);
  return data as Task[];
}

export async function createTask(
  task: Omit<Task, 'id' | 'created_at' | 'updated_at' | 'status' | 'created_by'>,
  client: SupabaseClient,
): Promise<Task> {
  const {
    data: { user },
  } = await client.auth.getUser();

  const { data, error } = await client
    .from('tasks')
    .insert({ ...task, status: 'pendiente', created_by: user?.id ?? null })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Task;
}

export async function updateTask(
  id: string,
  fields: Partial<Omit<Task, 'id' | 'contract_id' | 'created_at' | 'updated_at' | 'created_by'>>,
  client: SupabaseClient,
): Promise<Task> {
  const { data, error } = await client.from('tasks').update(fields).eq('id', id).select().single();

  if (error) throw new Error(error.message);
  return data as Task;
}

export async function updateTaskStatus(
  id: string,
  status: TaskStatus,
  client: SupabaseClient,
): Promise<Task> {
  return updateTask(id, { status }, client);
}

export async function deleteTask(id: string, client: SupabaseClient): Promise<void> {
  const { error } = await client.from('tasks').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

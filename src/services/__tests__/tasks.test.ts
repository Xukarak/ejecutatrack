import { describe, it, expect } from 'vitest';
import {
  getTasks,
  getTasksByContract,
  createTask,
  updateTaskStatus,
  deleteTask,
} from '@/services/tasks';
import { createMockClient } from '@/test/mock-supabase';

describe('services/tasks', () => {
  it('getTasks devuelve la lista sin filtrar por contrato (confía en RLS)', async () => {
    const m = createMockClient({
      results: [{ data: [{ id: 't1' }, { id: 't2' }], error: null }],
    });
    const tasks = await getTasks(m.client);
    expect(tasks).toEqual([{ id: 't1' }, { id: 't2' }]);
    expect(m.eqs).toEqual([]); // sin .eq('contract_id', ...) — a diferencia de getTasksByContract
  });

  it('getTasksByContract filtra por contract_id', async () => {
    const m = createMockClient({ results: [{ data: [{ id: 't1' }], error: null }] });
    const tasks = await getTasksByContract('c1', m.client);
    expect(tasks).toEqual([{ id: 't1' }]);
    expect(m.eqs).toContainEqual({ col: 'contract_id', val: 'c1' });
  });

  it('getTasksByContract con contrato sin tareas devuelve []', async () => {
    const m = createMockClient({ results: [{ data: [], error: null }] });
    const tasks = await getTasksByContract('c1', m.client);
    expect(tasks).toEqual([]);
  });

  it('createTask siempre nace en pendiente e inyecta created_by del usuario autenticado', async () => {
    const m = createMockClient({
      authUser: { id: 'user-1' },
      results: [{ data: { id: 't1', status: 'pendiente' }, error: null }],
    });
    await createTask({ contract_id: 'c1', title: 'Revisar planos' }, m.client);
    const inserted = m.inserts[0] as { status: string; created_by: string };
    expect(inserted.status).toBe('pendiente');
    expect(inserted.created_by).toBe('user-1');
  });

  it('updateTaskStatus actualiza el status', async () => {
    const m = createMockClient({
      results: [{ data: { id: 't1', status: 'cerrada' }, error: null }],
    });
    const result = await updateTaskStatus('t1', 'cerrada', m.client);
    expect(result).toMatchObject({ status: 'cerrada' });
    expect(m.updates[0]).toEqual({ status: 'cerrada' });
    expect(m.ops).toContain('update');
  });

  it('deleteTask elimina la tarea', async () => {
    const m = createMockClient({ results: [{ error: null }] });
    await expect(deleteTask('t1', m.client)).resolves.toBeUndefined();
    expect(m.ops).toContain('delete');
  });
});

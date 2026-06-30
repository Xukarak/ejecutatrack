import { vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Mock mínimo del cliente de Supabase para pruebas de integración de servicios.
 * Cada operación terminal (`.single()`, `.maybeSingle()` o el `await` del builder)
 * consume el siguiente resultado de la cola `results`, en orden.
 */
export interface MockResult {
  data?: unknown;
  error?: { message: string } | null;
  count?: number;
}

export function createMockClient(
  opts: { authUser?: { id: string } | null; results?: MockResult[] } = {},
) {
  const authUser = opts.authUser === undefined ? { id: 'user-1' } : opts.authUser;
  const queue: MockResult[] = [...(opts.results ?? [])];

  const tables: string[] = [];
  const ops: string[] = [];
  const inserts: unknown[] = [];
  const updates: unknown[] = [];
  const eqs: { col: string; val: unknown }[] = [];
  const gtes: { col: string; val: unknown }[] = [];
  const ltes: { col: string; val: unknown }[] = [];

  const next = (): MockResult =>
    queue.length ? (queue.shift() as MockResult) : { data: null, error: null };

  function makeBuilder() {
    const builder: Record<string, unknown> = {};
    const pass = () => builder;
    builder.select = pass;
    builder.eq = (col: string, val: unknown) => {
      eqs.push({ col, val });
      return builder;
    };
    builder.gte = (col: string, val: unknown) => {
      gtes.push({ col, val });
      return builder;
    };
    builder.lte = (col: string, val: unknown) => {
      ltes.push({ col, val });
      return builder;
    };
    builder.order = pass;
    builder.in = pass;
    builder.insert = (payload: unknown) => {
      ops.push('insert');
      inserts.push(payload);
      return builder;
    };
    builder.update = (payload: unknown) => {
      ops.push('update');
      updates.push(payload);
      return builder;
    };
    builder.delete = () => {
      ops.push('delete');
      return builder;
    };
    builder.single = () => Promise.resolve(next());
    builder.maybeSingle = () => Promise.resolve(next());
    builder.then = (resolve: (v: MockResult) => unknown, reject?: (e: unknown) => unknown) =>
      Promise.resolve(next()).then(resolve, reject);
    return builder;
  }

  const client = {
    from: (table: string) => {
      tables.push(table);
      return makeBuilder();
    },
    auth: {
      getUser: vi.fn(async () => ({ data: { user: authUser } })),
      signInWithPassword: vi.fn(async () => next()),
      signUp: vi.fn(async () => next()),
      signOut: vi.fn(async () => ({ error: null })),
    },
  };

  return {
    client: client as unknown as SupabaseClient,
    auth: client.auth,
    tables,
    ops,
    inserts,
    updates,
    eqs,
    gtes,
    ltes,
  };
}

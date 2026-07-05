-- ============================================================================
-- EjecutaTrack — Hito 9: Tablero de Tareas (docs/specs/tasks.spec.md)
-- Migración incremental (no se edita el init monolítico, que puede ya estar
-- aplicado en el proyecto de Supabase de desarrollo/producción).
-- ============================================================================

-- 1. Tabla tasks
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  contract_id  uuid not null references public.contracts (id) on delete cascade,
  title        text not null,
  description  text,
  assignee_id  uuid references public.profiles (id) on delete set null,
  due_date     date,
  status       text not null default 'pendiente'
               check (status in ('pendiente', 'en_progreso', 'bloqueada', 'cerrada')),
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 2. Trigger updated_at (reutiliza public.set_updated_at() del init)
drop trigger if exists trg_tasks_updated on public.tasks;
create trigger trg_tasks_updated before update on public.tasks
  for each row execute function public.set_updated_at();

-- 3. RLS (mismo patrón que contract_items/cost_records: CRUD completo para
--    cualquier miembro del contrato — ver docs/specs/tasks.spec.md §5 Permisos)
alter table public.tasks enable row level security;

drop policy if exists tasks_all on public.tasks;
create policy tasks_all on public.tasks
  for all to authenticated
  using (public.is_contract_member(contract_id))
  with check (public.is_contract_member(contract_id));

-- 4. Grants (el GRANT ... ON ALL TABLES del init es una foto fija al momento de
--    ejecutarse, no aplica retroactivamente a tablas nuevas de migraciones futuras)
grant select, insert, update, delete on public.tasks to authenticated;

-- 5. Índices (las FKs no se indexan automáticamente en Postgres)
create index if not exists idx_tasks_contract on public.tasks (contract_id);
create index if not exists idx_tasks_assignee on public.tasks (assignee_id);
create index if not exists idx_tasks_status   on public.tasks (status);
create index if not exists idx_tasks_due_date on public.tasks (due_date);

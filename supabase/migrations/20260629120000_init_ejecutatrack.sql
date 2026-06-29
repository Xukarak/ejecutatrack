-- ============================================================================
-- EjecutaTrack — Migración inicial (esquema completo del MVP)
-- Refleja ARCHITECTURE.md (modelo relacional, RLS por membresía, triggers).
-- Ejecutar en Supabase (SQL Editor o `supabase db push`).
-- Idempotencia básica: usa IF NOT EXISTS donde aplica.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLAS
-- ----------------------------------------------------------------------------

-- 1.1 profiles (extiende auth.users)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  full_name   text not null,
  role        text not null default 'director'
              check (role in ('director', 'residente', 'interventor', 'contratista')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 1.2 contracts
create table if not exists public.contracts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  name          text not null,
  code          text not null,
  client        text not null,
  initial_value numeric(15, 2) not null check (initial_value >= 0),
  start_date    date not null,
  end_date      date not null check (end_date >= start_date),
  status        text not null default 'planificacion'
                check (status in ('planificacion', 'ejecucion', 'suspendido', 'liquidado')),
  location      text,
  observations  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 1.3 contract_members (acceso multi-rol)
create table if not exists public.contract_members (
  id          uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        text not null default 'residente'
              check (role in ('director', 'residente', 'interventor', 'contratista')),
  invited_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (contract_id, user_id)
);

-- 1.4 contract_items (presupuesto)
create table if not exists public.contract_items (
  id          uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  chapter     text not null,
  code        text not null,
  description text not null,
  unit        text not null,
  quantity    numeric(12, 3) not null check (quantity > 0),
  unit_value  numeric(15, 2) not null check (unit_value >= 0),
  total_value numeric(15, 2) generated always as (quantity * unit_value) stored,
  created_at  timestamptz not null default now()
);

-- 1.5 schedule_entries (programación planeada)
create table if not exists public.schedule_entries (
  id               uuid primary key default gen_random_uuid(),
  item_id          uuid not null references public.contract_items (id) on delete cascade,
  period_start     date not null,
  period_end       date not null check (period_end >= period_start),
  planned_quantity numeric(12, 3) not null check (planned_quantity > 0),
  created_at       timestamptz not null default now()
);

-- 1.6 progress_reports (avance físico real)
create table if not exists public.progress_reports (
  id           uuid primary key default gen_random_uuid(),
  item_id      uuid not null references public.contract_items (id) on delete cascade,
  report_date  date not null default current_date,
  quantity     numeric(12, 3) not null check (quantity > 0),
  reported_by  uuid references public.profiles (id),
  evidence_url text,
  observations text,
  created_at   timestamptz not null default now()
);

-- 1.7 cost_records (costos reales)
create table if not exists public.cost_records (
  id           uuid primary key default gen_random_uuid(),
  contract_id  uuid not null references public.contracts (id) on delete cascade,
  item_id      uuid references public.contract_items (id) on delete set null,
  date         date not null default current_date,
  category     text not null
               check (category in ('materiales', 'mano_obra', 'equipos', 'transporte',
                                   'seguridad_social', 'administrativos', 'otros')),
  concept      text not null,
  value        numeric(15, 2) not null check (value > 0),
  provider     text,
  support_url  text,
  observations text,
  created_at   timestamptz not null default now()
);

-- 1.8 tax_settings (IVA sobre utilidad del AIU + componentes AIU)
create table if not exists public.tax_settings (
  contract_id            uuid primary key references public.contracts (id) on delete cascade,
  iva_pct                numeric(5, 2) not null default 19.00,
  aiu_administracion_pct numeric(5, 2) not null default 0.00,
  aiu_imprevistos_pct    numeric(5, 2) not null default 0.00,
  aiu_utilidad_pct       numeric(5, 2) not null default 0.00,
  updated_at             timestamptz not null default now()
);

-- 1.9 contract_deductions (lista configurable: estampillas, retenciones, etc.)
create table if not exists public.contract_deductions (
  id          uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  name        text not null,
  percentage  numeric(5, 2) not null check (percentage >= 0),
  base        text not null default 'valor_ejecutado'
              check (base in ('valor_ejecutado', 'utilidad')),
  created_at  timestamptz not null default now()
);

-- 1.10 subcontractors
create table if not exists public.subcontractors (
  id          uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  name        text not null,
  document_id text not null,
  phone       text,
  specialty   text,
  created_at  timestamptz not null default now()
);

-- 1.11 payment_cuts (cortes de pago a subcontratistas)
create table if not exists public.payment_cuts (
  id                       uuid primary key default gen_random_uuid(),
  subcontractor_id         uuid not null references public.subcontractors (id) on delete cascade,
  item_id                  uuid not null references public.contract_items (id) on delete cascade,
  cut_date                 date not null default current_date,
  quantity_claimed         numeric(12, 3) not null check (quantity_claimed > 0),
  value_to_pay             numeric(15, 2) not null check (value_to_pay >= 0),
  social_security_verified boolean not null default false,
  status                   text not null default 'pendiente'
                           check (status in ('pendiente', 'aprobado', 'pagado', 'rechazado')),
  observations             text,
  created_at               timestamptz not null default now(),
  -- Regla de negocio (PRD §9): no se puede aprobar/pagar sin seguridad social al día.
  constraint cut_requires_social_security
    check (status in ('pendiente', 'rechazado') or social_security_verified = true)
);

-- ----------------------------------------------------------------------------
-- 2. FUNCIONES DE APOYO (SECURITY DEFINER, anti-recursión en RLS)
-- ----------------------------------------------------------------------------

create or replace function public.is_contract_member(target_contract_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.contract_members m
    where m.contract_id = target_contract_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_contract_director(target_contract_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.contract_members m
    where m.contract_id = target_contract_id
      and m.user_id = auth.uid()
      and m.role = 'director'
  );
$$;

create or replace function public.is_item_member(target_item_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.contract_items ci
    join public.contract_members m on m.contract_id = ci.contract_id
    where ci.id = target_item_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_subcontractor_member(target_sub_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.subcontractors s
    join public.contract_members m on m.contract_id = s.contract_id
    where s.id = target_sub_id and m.user_id = auth.uid()
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. TRIGGERS
-- ----------------------------------------------------------------------------

-- 3.1 updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_contracts_updated on public.contracts;
create trigger trg_contracts_updated before update on public.contracts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tax_settings_updated on public.tax_settings;
create trigger trg_tax_settings_updated before update on public.tax_settings
  for each row execute function public.set_updated_at();

-- 3.2 Crear perfil al registrarse un usuario en Auth
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'Usuario Nuevo'),
    coalesce(new.raw_user_meta_data ->> 'role', 'director')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3.3 Al crear un contrato: registrar al creador como director, crear tax_settings
--     por defecto y sugerir deducciones comunes (en 0%, editables).
create or replace function public.handle_new_contract()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.contract_members (contract_id, user_id, role, invited_by)
  values (new.id, new.user_id, 'director', new.user_id);

  insert into public.tax_settings (contract_id) values (new.id);

  insert into public.contract_deductions (contract_id, name, percentage) values
    (new.id, 'Retención en la fuente', 0),
    (new.id, 'Retención de ICA', 0);

  return new;
end;
$$;

drop trigger if exists on_contract_created on public.contracts;
create trigger on_contract_created
  after insert on public.contracts
  for each row execute function public.handle_new_contract();

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------

alter table public.profiles            enable row level security;
alter table public.contracts           enable row level security;
alter table public.contract_members    enable row level security;
alter table public.contract_items      enable row level security;
alter table public.schedule_entries    enable row level security;
alter table public.progress_reports    enable row level security;
alter table public.cost_records        enable row level security;
alter table public.tax_settings        enable row level security;
alter table public.contract_deductions enable row level security;
alter table public.subcontractors      enable row level security;
alter table public.payment_cuts        enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert to authenticated with check (auth.uid() = id);

-- contracts
drop policy if exists contracts_select on public.contracts;
create policy contracts_select on public.contracts
  for select to authenticated
  using (user_id = auth.uid() or public.is_contract_member(id));

drop policy if exists contracts_insert on public.contracts;
create policy contracts_insert on public.contracts
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists contracts_update on public.contracts;
create policy contracts_update on public.contracts
  for update to authenticated
  using (user_id = auth.uid() or public.is_contract_director(id))
  with check (user_id = auth.uid() or public.is_contract_director(id));

drop policy if exists contracts_delete on public.contracts;
create policy contracts_delete on public.contracts
  for delete to authenticated using (user_id = auth.uid());

-- contract_members
drop policy if exists members_select on public.contract_members;
create policy members_select on public.contract_members
  for select to authenticated using (public.is_contract_member(contract_id));

drop policy if exists members_write on public.contract_members;
create policy members_write on public.contract_members
  for all to authenticated
  using (public.is_contract_director(contract_id))
  with check (public.is_contract_director(contract_id));

-- Tablas hijas ligadas directamente a contract_id
drop policy if exists items_all on public.contract_items;
create policy items_all on public.contract_items
  for all to authenticated
  using (public.is_contract_member(contract_id))
  with check (public.is_contract_member(contract_id));

drop policy if exists costs_all on public.cost_records;
create policy costs_all on public.cost_records
  for all to authenticated
  using (public.is_contract_member(contract_id))
  with check (public.is_contract_member(contract_id));

drop policy if exists tax_all on public.tax_settings;
create policy tax_all on public.tax_settings
  for all to authenticated
  using (public.is_contract_member(contract_id))
  with check (public.is_contract_member(contract_id));

drop policy if exists deductions_all on public.contract_deductions;
create policy deductions_all on public.contract_deductions
  for all to authenticated
  using (public.is_contract_member(contract_id))
  with check (public.is_contract_member(contract_id));

drop policy if exists subs_all on public.subcontractors;
create policy subs_all on public.subcontractors
  for all to authenticated
  using (public.is_contract_member(contract_id))
  with check (public.is_contract_member(contract_id));

-- Tablas hijas ligadas vía item_id
drop policy if exists schedule_all on public.schedule_entries;
create policy schedule_all on public.schedule_entries
  for all to authenticated
  using (public.is_item_member(item_id))
  with check (public.is_item_member(item_id));

drop policy if exists progress_all on public.progress_reports;
create policy progress_all on public.progress_reports
  for all to authenticated
  using (public.is_item_member(item_id))
  with check (public.is_item_member(item_id));

-- payment_cuts ligada vía subcontractor_id
drop policy if exists cuts_all on public.payment_cuts;
create policy cuts_all on public.payment_cuts
  for all to authenticated
  using (public.is_subcontractor_member(subcontractor_id))
  with check (public.is_subcontractor_member(subcontractor_id));

-- ----------------------------------------------------------------------------
-- 5. GRANTS (RLS sigue gobernando las filas)
-- ----------------------------------------------------------------------------

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- ----------------------------------------------------------------------------
-- 6. ÍNDICES (las FKs no se indexan automáticamente en Postgres)
-- ----------------------------------------------------------------------------

create index if not exists idx_contracts_user            on public.contracts (user_id);
create index if not exists idx_members_user              on public.contract_members (user_id);
create index if not exists idx_members_contract          on public.contract_members (contract_id);
create index if not exists idx_items_contract            on public.contract_items (contract_id);
create index if not exists idx_schedule_item             on public.schedule_entries (item_id);
create index if not exists idx_progress_item             on public.progress_reports (item_id);
create index if not exists idx_costs_contract            on public.cost_records (contract_id);
create index if not exists idx_costs_item                on public.cost_records (item_id);
create index if not exists idx_deductions_contract       on public.contract_deductions (contract_id);
create index if not exists idx_subcontractors_contract   on public.subcontractors (contract_id);
create index if not exists idx_cuts_subcontractor        on public.payment_cuts (subcontractor_id);
create index if not exists idx_cuts_item                 on public.payment_cuts (item_id);

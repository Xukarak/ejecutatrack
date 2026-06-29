# SPEC-03: Esquema de Base de Datos y Seguridad (v0.1.0)

Este documento define el script de inicialización SQL físico de la base de datos (PostgreSQL/Supabase) para el Hito 1 de **EjecutaTrack**, alineado rigurosamente con la arquitectura de membresía multi-rol y deducciones dinámicas.

---

## 1. Definición del Esquema DDL

```sql
-- 1. TABLA DE PERFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'director' CHECK (role IN ('director', 'residente', 'interventor', 'contratista')),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 2. TABLA DE CONTRATOS
CREATE TABLE IF NOT EXISTS public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, -- Creador del contrato
  name text NOT NULL,
  code text NOT NULL,
  client text NOT NULL,
  initial_value numeric(15,2) NOT NULL CHECK (initial_value >= 0),
  start_date date NOT NULL,
  end_date date NOT NULL CHECK (end_date >= start_date),
  status text NOT NULL DEFAULT 'planificacion' CHECK (status IN ('planificacion', 'ejecucion', 'suspendido', 'liquidado')),
  location text,
  observations text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 3. TABLA DE MIEMBROS DE CONTRATO (Colaboración Multi-Rol)
CREATE TABLE IF NOT EXISTS public.contract_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'residente' CHECK (role IN ('director', 'residente', 'interventor', 'contratista')),
  invited_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE (contract_id, user_id)
);

-- 4. TABLA DE ÍTEMS DE CONTRATO (Presupuesto)
CREATE TABLE IF NOT EXISTS public.contract_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  chapter text NOT NULL,
  code text NOT NULL,
  description text NOT NULL,
  unit text NOT NULL,
  quantity numeric(12,3) NOT NULL CHECK (quantity > 0),
  unit_value numeric(15,2) NOT NULL CHECK (unit_value >= 0),
  total_value numeric(15,2) GENERATED ALWAYS AS (quantity * unit_value) STORED,
  created_at timestamp with time zone DEFAULT now()
);

-- 5. TABLA DE PROGRAMACIÓN PLANEADA (Cronograma)
CREATE TABLE IF NOT EXISTS public.schedule_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.contract_items(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  planned_quantity numeric(12,3) NOT NULL CHECK (planned_quantity > 0),
  created_at timestamp with time zone DEFAULT now()
);

-- 6. TABLA DE CONFIGURACIÓN TRIBUTARIA ESTRUCTURAL (AIU e IVA)
CREATE TABLE IF NOT EXISTS public.tax_settings (
  contract_id uuid PRIMARY KEY REFERENCES public.contracts(id) ON DELETE CASCADE,
  iva_pct numeric(5,2) NOT NULL DEFAULT 19.00 CHECK (iva_pct >= 0 AND iva_pct <= 100),
  aiu_administracion_pct numeric(5,2) NOT NULL DEFAULT 0.00 CHECK (aiu_administracion_pct >= 0 AND aiu_administracion_pct <= 100),
  aiu_imprevistos_pct numeric(5,2) NOT NULL DEFAULT 0.00 CHECK (aiu_imprevistos_pct >= 0 AND aiu_imprevistos_pct <= 100),
  aiu_utilidad_pct numeric(5,2) NOT NULL DEFAULT 0.00 CHECK (aiu_utilidad_pct >= 0 AND aiu_utilidad_pct <= 100),
  updated_at timestamp with time zone DEFAULT now()
);

-- 7. TABLA DE DEDUCCIONES VARIABLES
CREATE TABLE IF NOT EXISTS public.contract_deductions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  name text NOT NULL,
  percentage numeric(5,2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
  base text NOT NULL DEFAULT 'valor_ejecutado' CHECK (base IN ('valor_ejecutado', 'utilidad')),
  created_at timestamp with time zone DEFAULT now()
);
```

---

## 2. Funciones y Triggers de Postgres

### A. Helper de Seguridad para evitar recursión de RLS

Funciones ejecutadas como `SECURITY DEFINER` para evitar recursión infinita de políticas RLS al evaluar pertenencia y permisos de dirección sobre contratos:

```sql
CREATE OR REPLACE FUNCTION public.is_contract_member(target_contract_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.contract_members
    WHERE contract_members.contract_id = target_contract_id
      AND contract_members.user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_contract_director(target_contract_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.contract_members
    WHERE contract_members.contract_id = target_contract_id
      AND contract_members.user_id = auth.uid()
      AND contract_members.role = 'director'
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;
```

### B. Trigger: Creación de Perfil al Registrarse (Auth users)

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', 'Usuario Nuevo'),
    'director'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### C. Trigger: Registro del Creador del Contrato como miembro 'director'

Al crear un contrato, se añade de forma automática al creador en la tabla `contract_members` con el rol de `director` para otorgarle acceso:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_contract()
RETURNS trigger AS $$
BEGIN
  -- 1. Insertar al creador como miembro director
  INSERT INTO public.contract_members (contract_id, user_id, role, invited_by)
  VALUES (new.id, new.user_id, 'director', new.user_id);

  -- 2. Inicializar los valores tributarios estructurales (AIU / IVA)
  INSERT INTO public.tax_settings (contract_id)
  VALUES (new.id);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_contract_created
  AFTER INSERT ON public.contracts
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_contract();
```

---

## 3. Políticas RLS (Row Level Security)

```sql
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_deductions ENABLE ROW LEVEL SECURITY;

-- Políticas de perfiles
CREATE POLICY "profiles_select_auth" ON public.profiles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "profiles_update_owner" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Políticas de miembros de contrato (lectura para miembros del mismo contrato)
CREATE POLICY "members_read_members" ON public.contract_members
  FOR SELECT TO authenticated USING (public.is_contract_member(contract_id));

CREATE POLICY "directors_manage_members" ON public.contract_members
  FOR ALL TO authenticated
  USING (public.is_contract_director(contract_id))
  WITH CHECK (public.is_contract_director(contract_id));

-- Políticas de contratos (seguridad basada en membresía)
CREATE POLICY "members_read_contract" ON public.contracts
  FOR SELECT TO authenticated USING (public.is_contract_member(id));

CREATE POLICY "users_insert_contract" ON public.contracts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "directors_write_contract" ON public.contracts
  FOR UPDATE TO authenticated
  USING (public.is_contract_director(id))
  WITH CHECK (public.is_contract_director(id));

-- Políticas heredadas de contratos en tablas hijas
CREATE POLICY "members_access_contract_items" ON public.contract_items
  FOR ALL TO authenticated
  USING (public.is_contract_member(contract_id))
  WITH CHECK (public.is_contract_member(contract_id));

CREATE POLICY "members_access_schedule_entries" ON public.schedule_entries
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.contract_items ci
      WHERE ci.id = schedule_entries.item_id
        AND public.is_contract_member(ci.contract_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.contract_items ci
      WHERE ci.id = schedule_entries.item_id
        AND public.is_contract_member(ci.contract_id)
    )
  );

CREATE POLICY "members_read_tax_settings" ON public.tax_settings
  FOR SELECT TO authenticated USING (public.is_contract_member(contract_id));

CREATE POLICY "directors_manage_tax_settings" ON public.tax_settings
  FOR ALL TO authenticated
  USING (public.is_contract_director(contract_id))
  WITH CHECK (public.is_contract_director(contract_id));

CREATE POLICY "members_read_contract_deductions" ON public.contract_deductions
  FOR SELECT TO authenticated USING (public.is_contract_member(contract_id));

CREATE POLICY "directors_manage_contract_deductions" ON public.contract_deductions
  FOR ALL TO authenticated
  USING (public.is_contract_director(contract_id))
  WITH CHECK (public.is_contract_director(contract_id));
```

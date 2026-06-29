# Base de Datos — EjecutaTrack (Supabase)

Guía para crear y dejar lista la base de datos del MVP. El esquema completo (tablas,
RLS por membresía, triggers, índices) vive en
[`migrations/20260629120000_init_ejecutatrack.sql`](migrations/20260629120000_init_ejecutatrack.sql)
y refleja `ARCHITECTURE.md`.

---

## 1. Crear el proyecto en Supabase

1. Entra a [supabase.com](https://supabase.com) → **New project**.
2. Define nombre (`ejecutatrack`), una contraseña de base de datos (guárdala) y la región
   más cercana (ej. `South America (São Paulo)`).
3. Espera a que el proyecto termine de aprovisionarse.

## 2. Aplicar el esquema

Elige UNA de las dos rutas.

### Ruta A — SQL Editor (rápida, sin instalar nada)

1. En el panel de Supabase: **SQL Editor → New query**.
2. Copia y pega TODO el contenido de
   `migrations/20260629120000_init_ejecutatrack.sql`.
3. **Run**. Debe terminar sin errores (crea 11 tablas, funciones, triggers, RLS e índices).

### Ruta B — Supabase CLI (recomendada para el equipo / control de versiones)

```bash
# instalar CLI (una vez): https://supabase.com/docs/guides/cli
supabase login
supabase link --project-ref <TU_PROJECT_REF>   # el ref está en Project Settings → General
supabase db push                                # aplica las migraciones de supabase/migrations
```

Ventaja: cada cambio futuro de esquema es una nueva migración versionada en Git,
y el CI/equipo lo aplica con `db push` (alineado con el flujo Git del README).

## 3. Configurar autenticación

En **Authentication → Providers → Email**:

- Deja **Email** habilitado.
- Para desarrollo, puedes desactivar **Confirm email** (en _Email → Confirm email_) para
  poder iniciar sesión inmediatamente tras registrarte. **Vuelve a activarlo en producción.**
- El trigger `on_auth_user_created` crea automáticamente la fila en `public.profiles`
  con el `full_name` y `role` enviados desde el registro.

## 4. Conectar la app (variables de entorno)

1. En **Project Settings → API** copia:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. En la raíz del proyecto, copia `.env.example` a `.env.local` y pega los valores:
   ```bash
   cp .env.example .env.local
   ```
3. Reinicia `npm run dev`.

## 5. Verificar que quedó lista

- **Table Editor**: deben verse las 11 tablas (`profiles`, `contracts`, `contract_members`,
  `contract_items`, `schedule_entries`, `progress_reports`, `cost_records`, `tax_settings`,
  `contract_deductions`, `subcontractors`, `payment_cuts`).
- **Authentication → Policies**: cada tabla debe mostrar **RLS habilitado** con políticas.
- Prueba E2E mínima: regístrate en la app → crea un contrato → confirma que aparece en el
  dashboard. Al crear el contrato, el trigger debe generar su `tax_settings` (IVA 19%) y dos
  deducciones sugeridas en 0%. Ábrelo en _Configuración_ para validarlo.

## 6. (Opcional) Generar tipos TypeScript desde la BD

En vez de mantener `src/types/schema.ts` a mano, puedes generar los tipos reales:

```bash
supabase gen types typescript --project-id <TU_PROJECT_REF> > src/types/database.types.ts
```

---

## Notas de diseño relevantes

- **RLS por membresía, no por propiedad.** El acceso se valida contra `contract_members`
  mediante funciones `SECURITY DEFINER` (`is_contract_member`, `is_contract_director`,
  `is_item_member`, `is_subcontractor_member`) para evitar recursión de políticas.
- **El creador queda como `director`** del contrato automáticamente (trigger
  `on_contract_created`), que además crea su `tax_settings` y deducciones sugeridas.
- **`tax_settings` se pre-crea por contrato**, por eso `updateTaxSettings` puede usar `UPDATE`
  (no requiere `upsert`). Si algún día se borra esa fila, la actualización fallaría.
- **IVA sobre la Utilidad del AIU** (default 19%). Las estampillas/retenciones son una lista
  configurable (`contract_deductions`). Ver `docs/specs/FINANCIAL_FORMULAS.md`.

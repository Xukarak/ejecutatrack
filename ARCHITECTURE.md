# ARCHITECTURE.md — EjecutaTrack

Este documento detalla la arquitectura del software, la organización de directorios del proyecto y el modelo relacional de la base de datos para la aplicación **EjecutaTrack**.

---

## 1. Arquitectura del Sistema

EjecutaTrack se implementará bajo una arquitectura desacoplada:

* **Capa de Presentación e Interfaz (Frontend):** Next.js (con React App Router), estilizado con Tailwind CSS. Toda la lógica de componentes se mantendrá modular.
* **Capa de Backend y Servicios (Backend-as-a-Service):** Supabase, que nos provee una base de datos relacional PostgreSQL, autenticación de usuarios integrada, almacenamiento de archivos (S3 Bucket) y políticas de seguridad por fila (RLS).
* **Flujo de Datos:** El frontend se comunica de manera directa con Supabase a través del SDK oficial de JavaScript (`@supabase/supabase-js`), protegiendo las credenciales mediante variables de entorno del servidor o políticas RLS en el cliente.

### 1.1. Principios Transversales (Decisiones de Arquitectura Obligatorias)

Estas decisiones son vinculantes para todo el desarrollo y atienden riesgos identificados en la supervisión técnica:

* **Precisión Monetaria (No Punto Flotante):** Los cálculos financieros **nunca** se realizarán con el tipo `number` nativo de JavaScript (sujeto a errores de coma flotante, ej. `0.1 + 0.2 !== 0.3`). En base de datos los montos usan `numeric(15,2)`; en el frontend **todo cálculo financiero** (utilidades, deducciones, ponderaciones) se hará mediante una librería de decimales (recomendado: **`decimal.js`** o **`dinero.js`**). Las funciones puras de cálculo recibirán y devolverán valores en este tipo, y solo se convertirán a `number`/`string` en el momento de renderizar. Esto es lo que garantiza el criterio del `QA_CHECKLIST.md` ("sin errores de redondeo de punto flotante").
* **Modelo de Acceso Multi-Rol:** El acceso a un contrato **no** se limita a su creador. Un contrato es un espacio colaborativo donde participan varios roles (director, residente, interventor, contratista). El control de acceso se basa en una tabla de **membresía explícita** (`contract_members`, ver sección 3) y no únicamente en `contracts.user_id`. Las políticas RLS validan pertenencia, no propiedad (ver sección 4).
* **Planeado vs. Real:** La propuesta de valor central ("sincronizar la programación inicial con el avance real") exige persistir la **programación planeada**, no solo el avance ejecutado. Esto se modela en la tabla `schedule_entries` (ver sección 3), que habilita el indicador "programado a la fecha" del dashboard.

```mermaid
graph TD
    Client[Cliente - Navegador Web / Next.js]
    Auth[Supabase Auth - Gestión de Sesiones]
    DB[(Supabase Database - PostgreSQL)]
    Storage[Supabase Storage - Soporte / Evidencias]
    
    Client -->|Autenticación| Auth
    Client -->|Consultas Seguras con RLS| DB
    Client -->|Carga de Documentos/Fotos| Storage
```

---

## 2. Estructura de Directorios del Código Fuente

El código en `src/` seguirá un orden modular centrado en funcionalidades:

```text
src/
├── app/                  # Sistema de enrutamiento basado en archivos (App Router)
│   ├── (auth)/           # Grupo de rutas para autenticación (login, registro)
│   ├── (dashboard)/      # Grupo de rutas protegidas para la aplicación
│   │   ├── contratos/    # Gestión y detalle de contratos
│   │   └── page.tsx      # Dashboard general
│   ├── layout.tsx        # Layout raíz de la app
│   └── page.tsx          # Landing page o redirección inicial
├── components/           # Componentes UI globales y reutilizables
│   ├── ui/               # Componentes atómicos (Button, Input, Card, Modal, Table)
│   └── layout/           # Componentes de estructura (Navbar, Sidebar, Footer)
├── features/             # Lógica y subcomponentes específicos por módulo de negocio
│   ├── auth/             # Componentes, ganchos y lógica de autenticación
│   ├── contracts/        # Formularios de creación y listas de contratos
│   ├── budget/           # Componentes de carga y visualización de presupuesto
│   ├── progress/         # Formularios de registro de avance
│   ├── costs/            # Listados y registros de egresos
│   └── subcontractors/   # Gestión de cortes y subcontratistas
├── hooks/                # Custom hooks globales
├── lib/                  # Clientes de servicios externos inicializados (Supabase client)
├── services/             # Funciones para llamadas a API o consultas a base de datos
├── styles/               # CSS global e integraciones de Tailwind
└── types/                # Interfaces y tipos globales de TypeScript
```

---

## 3. Modelo Relacional de Base de Datos (Supabase / PostgreSQL)

Proponemos la siguiente estructura de tablas relacionales. Toda tabla en el esquema público contará con políticas **RLS (Row Level Security)** habilitadas para asegurar que un usuario solo pueda leer y escribir registros que le correspondan.

### Diagrama Entidad-Relación

```mermaid
erDiagram
    PROFILES ||--o{ CONTRACTS : "crea"
    PROFILES ||--o{ CONTRACT_MEMBERS : "participa en"
    CONTRACTS ||--o{ CONTRACT_MEMBERS : "comparte con"
    CONTRACTS ||--o{ CONTRACT_ITEMS : "contiene"
    CONTRACTS ||--|| TAX_SETTINGS : "tiene"
    CONTRACTS ||--o{ CONTRACT_DEDUCTIONS : "descuenta"
    CONTRACTS ||--o{ COST_RECORDS : "acumula"
    CONTRACTS ||--o{ SUBCONTRACTORS : "emplea"
    CONTRACT_ITEMS ||--o{ SCHEDULE_ENTRIES : "programa"
    CONTRACT_ITEMS ||--o{ PROGRESS_REPORTS : "registra"
    CONTRACT_ITEMS ||--o{ PAYMENT_CUTS : "detalla"
    SUBCONTRACTORS ||--o{ PAYMENT_CUTS : "recibe"
```

### Detalle de Tablas

#### 1. Tabla: `profiles`
Contiene la información de perfil de los usuarios registrados, extendiendo los usuarios del esquema de autenticación interno de Supabase (`auth.users`).

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, REFERENCES auth.users(id) ON DELETE CASCADE` | ID de usuario de Supabase Auth |
| `email` | `text` | `NOT NULL, UNIQUE` | Correo electrónico |
| `full_name` | `text` | `NOT NULL` | Nombre completo del usuario |
| `role` | `text` | `DEFAULT 'director'` | Rol asignado (ej. director, residente, interventor) |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Fecha de creación del registro |
| `updated_at` | `timestamp with time zone` | `DEFAULT now()` | Última actualización |

#### 2. Tabla: `contracts`
Almacena la información de los contratos de obra creados por los directores.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID del contrato |
| `user_id` | `uuid` | `NOT NULL, REFERENCES profiles(id) ON DELETE CASCADE` | Usuario propietario del contrato |
| `name` | `text` | `NOT NULL` | Nombre del proyecto u obra |
| `code` | `text` | `NOT NULL` | Número del contrato o código único |
| `client` | `text` | `NOT NULL` | Entidad contratante / Cliente |
| `initial_value` | `numeric(15,2)` | `NOT NULL, CHECK (initial_value >= 0)` | Valor inicial presupuestado |
| `start_date` | `date` | `NOT NULL` | Fecha de inicio de obras |
| `end_date` | `date` | `NOT NULL, CHECK (end_date >= start_date)` | Fecha de finalización programada |
| `status` | `text` | `NOT NULL, DEFAULT 'planificacion'` | Estado (`planificacion`, `ejecucion`, `suspendido`, `liquidado`) |
| `location` | `text` | | Dirección o geolocalización |
| `observations` | `text` | | Notas adicionales |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |
| `updated_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

#### 3. Tabla: `contract_members`
Define qué usuarios participan en cada contrato y con qué rol. Es la tabla que habilita la colaboración multi-rol (director, residente, interventor, contratista) y la base del control de acceso por membresía. El creador del contrato se inserta automáticamente como miembro con rol `director` (ver triggers, sección 5).

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID de la membresía |
| `contract_id` | `uuid` | `NOT NULL, REFERENCES contracts(id) ON DELETE CASCADE` | Contrato compartido |
| `user_id` | `uuid` | `NOT NULL, REFERENCES profiles(id) ON DELETE CASCADE` | Usuario participante |
| `role` | `text` | `NOT NULL, DEFAULT 'residente'` | Rol en el contrato (`director`, `residente`, `interventor`, `contratista`) |
| `invited_by` | `uuid` | `REFERENCES profiles(id) ON DELETE SET NULL` | Usuario que otorgó el acceso |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |
| — | — | `UNIQUE (contract_id, user_id)` | Un usuario no puede estar duplicado en el mismo contrato |

> **Nota de permisos:** el `role` no solo controla la visibilidad, sino la capacidad de acción. Como guía base para el MVP: `director` (acceso total), `residente` (crea reportes de avance y costos, no edita el contrato ni las deducciones), `interventor` (lectura + validación de avances/cortes), `contratista` (lectura de su información). El detalle fino se afina por cada SPEC de módulo.

---

#### 4. Tabla: `contract_items`
Contiene el presupuesto detallado de ítems y actividades asociados a cada contrato.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID del ítem |
| `contract_id` | `uuid` | `NOT NULL, REFERENCES contracts(id) ON DELETE CASCADE` | Contrato al que pertenece |
| `chapter` | `text` | `NOT NULL` | Nombre del capítulo (ej. Cimentación) |
| `code` | `text` | `NOT NULL` | Código identificador (ej. 1.1, 2.3.1) |
| `description` | `text` | `NOT NULL` | Descripción de la actividad |
| `unit` | `text` | `NOT NULL` | Unidad de medida (m, m2, m3, kg, un, etc.) |
| `quantity` | `numeric(12,3)` | `NOT NULL, CHECK (quantity > 0)` | Cantidad de obra contratada |
| `unit_value` | `numeric(15,2)` | `NOT NULL, CHECK (unit_value >= 0)` | Valor unitario contractual |
| `total_value` | `numeric(15,2)` | `GENERATED ALWAYS AS (quantity * unit_value) STORED` | Valor total del ítem |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

#### 5. Tabla: `schedule_entries`
Almacena la **programación planeada** de cada ítem de obra distribuida en el tiempo. Es la contraparte de `progress_reports` (avance real) y permite responder la pregunta núcleo del producto: *"¿cuánto estaba programado ejecutar a la fecha?"*. Cada fila representa la cantidad que se planea ejecutar de un ítem dentro de un periodo.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID de la programación |
| `item_id` | `uuid` | `NOT NULL, REFERENCES contract_items(id) ON DELETE CASCADE` | Ítem de obra programado |
| `period_start` | `date` | `NOT NULL` | Inicio del periodo planeado |
| `period_end` | `date` | `NOT NULL, CHECK (period_end >= period_start)` | Fin del periodo planeado |
| `planned_quantity` | `numeric(12,3)` | `NOT NULL, CHECK (planned_quantity > 0)` | Cantidad que se planea ejecutar en el periodo |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

> **Cálculo "Programado a la Fecha":** la cantidad acumulada programada de un ítem hasta hoy es `SUM(planned_quantity) WHERE period_end <= CURRENT_DATE`. El valor planeado se obtiene multiplicando por `unit_value`, y el avance planeado del contrato se pondera con el peso porcentual del ítem (misma lógica que el avance real, ver `PRODUCT_REQUIREMENTS.md` §5). La suma de `planned_quantity` de un ítem **no debería** superar su `quantity` contratada (validación de aplicación, con alerta visual).

---

#### 6. Tabla: `progress_reports`
Registros del avance físico ingresado periódicamente por el personal técnico en campo.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID del reporte de avance |
| `item_id` | `uuid` | `NOT NULL, REFERENCES contract_items(id) ON DELETE CASCADE` | Ítem de obra correspondiente |
| `report_date` | `date` | `NOT NULL, DEFAULT CURRENT_DATE` | Fecha del avance físico |
| `quantity` | `numeric(12,3)` | `NOT NULL, CHECK (quantity > 0)` | Cantidad física ejecutada en este reporte |
| `reported_by` | `uuid` | `REFERENCES profiles(id)` | Usuario residente o inspector |
| `evidence_url` | `text` | | Enlace a fotos o actas en Supabase Storage |
| `observations` | `text` | | Comentarios del reporte |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

#### 7. Tabla: `cost_records`
Registros administrativos de egresos y costos reales de la obra.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID del egreso |
| `contract_id` | `uuid` | `NOT NULL, REFERENCES contracts(id) ON DELETE CASCADE` | Contrato asociado |
| `item_id` | `uuid` | `REFERENCES contract_items(id) ON DELETE SET NULL` | Ítem de obra relacionado (opcional) |
| `date` | `date` | `NOT NULL, DEFAULT CURRENT_DATE` | Fecha del egreso |
| `category` | `text` | `NOT NULL` | Categoría (materiales, mano_obra, equipos, etc.) |
| `concept` | `text` | `NOT NULL` | Descripción del pago / Concepto |
| `value` | `numeric(15,2)` | `NOT NULL, CHECK (value > 0)` | Valor total gastado sin impuestos |
| `provider` | `text` | | Proveedor o beneficiario |
| `support_url` | `text` | | Enlace a PDF de factura o recibo |
| `observations` | `text` | | Notas adicionales |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

#### 8. Tabla: `tax_settings`
Configuración tributaria estructural del contrato (relación 1-a-1). Contiene el **IVA** (que se calcula sobre la utilidad del AIU) y los tres componentes del **AIU**, cuyos porcentajes ingresa el usuario libremente. Las demás deducciones variables (retenciones, estampillas, etc.) **no** viven aquí: se modelan como una lista en `contract_deductions`.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `contract_id` | `uuid` | `PRIMARY KEY, REFERENCES contracts(id) ON DELETE CASCADE` | Contrato asociado (relación 1-a-1) |
| `iva_pct` | `numeric(5,2)` | `NOT NULL, DEFAULT 19.00` | Porcentaje de IVA. Se calcula **sobre la Utilidad del AIU** (no sobre el valor total). Editable por contrato. |
| `aiu_administracion_pct` | `numeric(5,2)` | `NOT NULL, DEFAULT 0.00` | Porcentaje AIU - Administración (lo ingresa el usuario) |
| `aiu_imprevistos_pct` | `numeric(5,2)` | `NOT NULL, DEFAULT 0.00` | Porcentaje AIU - Imprevistos (lo ingresa el usuario) |
| `aiu_utilidad_pct` | `numeric(5,2)` | `NOT NULL, DEFAULT 0.00` | Porcentaje AIU - Utilidad (lo ingresa el usuario; es la base del IVA) |
| `updated_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

#### 9. Tabla: `contract_deductions`
Lista **configurable** de deducciones variables por contrato. El usuario agrega cada descuento con su nombre y porcentaje (retención en la fuente, retención de ICA, estampilla pro-cultura, pro-desarrollo, pro-deporte, etc.). Es una relación 1-a-muchos: un contrato tiene tantas deducciones como el usuario defina.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID de la deducción |
| `contract_id` | `uuid` | `NOT NULL, REFERENCES contracts(id) ON DELETE CASCADE` | Contrato al que aplica |
| `name` | `text` | `NOT NULL` | Nombre del descuento (ej. "Retención en la fuente", "Estampilla Pro-Cultura") |
| `percentage` | `numeric(5,2)` | `NOT NULL, CHECK (percentage >= 0)` | Porcentaje del descuento |
| `base` | `text` | `NOT NULL, DEFAULT 'valor_ejecutado'` | Base sobre la que se calcula (`valor_ejecutado` o `utilidad`). Por defecto, sobre el valor ejecutado facturable. |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

> **Sugerencias iniciales (seed):** al crear un contrato se pueden pre-cargar como sugerencia las deducciones más comunes (Retención en la fuente, Retención de ICA) con porcentaje en `0.00` para que el usuario solo ajuste el valor; el usuario puede borrarlas o agregar las que necesite. Las fórmulas completas están en [`docs/specs/FINANCIAL_FORMULAS.md`](docs/specs/FINANCIAL_FORMULAS.md).

#### 10. Tabla: `subcontractors`
Registro de los subcontratistas, maestros y empresas de alquiler contratadas en el proyecto.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID del subcontratista |
| `contract_id` | `uuid` | `NOT NULL, REFERENCES contracts(id) ON DELETE CASCADE` | Contrato asociado |
| `name` | `text` | `NOT NULL` | Nombre o Razón Social |
| `document_id` | `text` | `NOT NULL` | NIT, Cédula o identificador fiscal |
| `phone` | `text` | | Número de contacto |
| `specialty` | `text` | | Tipo de trabajo (obra civil, acero, cunetas) |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

#### 11. Tabla: `payment_cuts`
Valuación de cortes de cobro parciales emitidos para subcontratistas en base al avance físico.

| Columna | Tipo de Datos | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | ID del corte de pago |
| `subcontractor_id` | `uuid` | `NOT NULL, REFERENCES subcontractors(id) ON DELETE CASCADE` | Subcontratista beneficiario |
| `item_id` | `uuid` | `NOT NULL, REFERENCES contract_items(id) ON DELETE CASCADE` | Actividad asociada del presupuesto |
| `cut_date` | `date` | `NOT NULL, DEFAULT CURRENT_DATE` | Fecha del corte de obra |
| `quantity_claimed` | `numeric(12,3)` | `NOT NULL, CHECK (quantity_claimed > 0)` | Cantidad física que reclama cobrar |
| `value_to_pay` | `numeric(15,2)` | `NOT NULL, CHECK (value_to_pay >= 0)` | Valor monetario a liquidar |
| `social_security_verified`| `boolean` | `NOT NULL, DEFAULT false` | Indica si presentó planilla de aportes al día |
| `status` | `text` | `NOT NULL, DEFAULT 'pendiente'` | Estado (`pendiente`, `aprobado`, `pagado`, `rechazado`) |
| `observations` | `text` | | Notas administrativas |
| `created_at` | `timestamp with time zone` | `DEFAULT now()` | Registro de fecha |

---

## 4. Estrategia de Seguridad RLS (Row Level Security)

El control de acceso se basa en **membresía explícita** (tabla `contract_members`), no únicamente en la propiedad. Esto permite que residentes, interventores y contratistas operen sobre el contrato según su rol, manteniendo aislada la información entre diferentes clientes constructores.

> **Importante — evitar recursión en RLS:** las políticas de `contracts` y de las tablas hijas consultan `contract_members`, y `contract_members` a su vez necesita saber a qué contratos pertenece el usuario. Para no caer en recursión infinita de políticas, la pertenencia se evalúa mediante una **función `SECURITY DEFINER`** que salta la RLS al consultar la tabla de membresía.

```sql
-- Helper central: ¿el usuario actual es miembro de este contrato?
CREATE OR REPLACE FUNCTION public.is_contract_member(target_contract_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.contract_members
    WHERE contract_members.contract_id = target_contract_id
      AND contract_members.user_id = auth.uid()
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;
```

1. **Tabla `profiles`**: RLS activo. Cualquier usuario autenticado puede leer perfiles (necesario para invitar miembros), pero solo el dueño del `id` puede modificar su información.
2. **Tabla `contract_members`**: RLS activo. Un usuario puede leer las membresías de los contratos a los que pertenece. La gestión de invitaciones (insertar/eliminar miembros) queda restringida al rol `director` del contrato. *Las consultas internas usan la función `SECURITY DEFINER` anterior para no provocar recursión.*
3. **Tabla `contracts`**: RLS activo. Lectura permitida a cualquier miembro; la edición/borrado del contrato se restringe al `director` (creador o rol asignado).
   ```sql
   CREATE POLICY "members_can_read_contract" ON public.contracts
   FOR SELECT USING ( public.is_contract_member(id) );
   ```
4. **Tablas hijas (`contract_items`, `schedule_entries`, `progress_reports`, `cost_records`, `tax_settings`, `contract_deductions`, `subcontractors`, `payment_cuts`)**: RLS activo. Cada registro hereda el acceso del contrato al que pertenece, validado contra la membresía del usuario autenticado.
   *Ejemplo SQL de política RLS para `contract_items`:*
   ```sql
   CREATE POLICY "members_access_contract_items" ON public.contract_items
   FOR ALL USING ( public.is_contract_member(contract_id) );
   ```
   Para tablas que se relacionan con el contrato de forma indirecta (`progress_reports` → `contract_items`, `schedule_entries` → `contract_items`, `payment_cuts` → `subcontractors`/`contract_items`), la política resuelve primero el `contract_id` correspondiente y luego aplica `is_contract_member(...)`.

> **Granularidad por rol (capa de aplicación + RLS):** la RLS garantiza el aislamiento entre contratos; las reglas finas por rol (ej. que un `interventor` no edite el presupuesto, o que un `residente` no cambie las deducciones) se refuerzan tanto en políticas `WITH CHECK` específicas como en la capa de servicios del frontend. El detalle se cierra en cada SPEC de módulo.

---

## 5. Triggers de Base de Datos Recomendados

### Creación Automática de Perfil de Usuario
Para asegurar que cada usuario que se registre por email en Supabase Auth cuente automáticamente con una fila correspondiente en la tabla pública `profiles`:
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### Registro Automático del Creador como Miembro `director`
Bajo el modelo de acceso por membresía (sección 4), el creador de un contrato debe quedar registrado en `contract_members` para conservar acceso a su propio contrato. Este trigger lo automatiza al insertar el contrato:
```sql
CREATE OR REPLACE FUNCTION public.handle_new_contract()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.contract_members (contract_id, user_id, role, invited_by)
  VALUES (new.id, new.user_id, 'director', new.user_id);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_contract_created
  AFTER INSERT ON public.contracts
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_contract();
```

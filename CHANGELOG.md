# CHANGELOG - EjecutaTrack

Todos los cambios notables en este proyecto serán documentados en este archivo. El formato está basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [v0.4.0] - 2026-06-30 — Cierre Hito 4: Costos Reales

### Añadido

- **Módulo de Costos** (`/contratos/[id]/costos`): registro de egresos por categoría, filtrado por categoría/fecha, y **Costo Real Acumulado (CRA)**. Servicio `costs.ts` con pruebas.
- **Guard de integridad (PRD §4):** `deleteItem` ahora bloquea el borrado de un ítem del presupuesto si tiene **reportes de avance** o **costos** vinculados (evita pérdida silenciosa de datos por cascada). Con pruebas.
- Helper `finance.suma` (`decimal.js`) para sumas monetarias con precisión, usado en el CRA.

### Cambiado

- El CRA de la pantalla de costos usa ahora `finance.suma` en vez de `number` nativo.

---

## [v0.4.1] - 2026-06-30 — Migración a tokens (Modo Claro / Campo) completa

### Añadido

- **Sistema de temas** con `next-themes`: tokens semánticos en `globals.css` para 3 temas — **Oscuro (default) · Claro · Campo** (alto contraste para uso en obra). Toggle en la topbar (`ThemeToggle`) y `Providers` en el layout raíz (sin parpadeo / FOUC).
- Nuevos tokens semánticos: `surface`, `sidebar`, `muted`, `subtle`, `border`, `input` (además de los existentes).
- `docs/design/TOKEN_MIGRATION.md`: tabla de mapeo y checklist.

### Cambiado

- **Toda la UI migrada a tokens** (funciona en los 3 temas): App Shell, Login, Registro, Dashboard, Crear/Editar contrato, Configuración, Presupuesto, Programación y avance (+ pestañas) y Costos. `grep` confirma 0 clases fijas `neutral-*`/`white` en `src/`.

### Corregido (QA visual)

- **Dashboard:** el "Avance Físico" de cada tarjeta estaba fijo en 0.00%; ahora calcula el avance real ponderado (`avancePonderado`) desde los reportes de avance. Verificado en vivo (ej. 6.67%).
- **Tema:** confirmado que el toggle Oscuro/Claro/Campo funciona end-to-end (la falla reportada era un dev server iniciado antes de instalar `next-themes`; requiere reiniciar `npm run dev`).

### Pendiente menor

- Decidir si los acentos fijos `red/blue` (estados de error/info) deben volverse tokens semánticos. El modo oscuro sigue siendo el default.

---

## [v0.3.0] - 2026-06-30 — Cierre Hito 3: Programación y Avance Físico

### Añadido

- **Avance físico real** (`progress_reports`): servicio `progress.ts` (con pruebas) y UI para reportar cantidad ejecutada por ítem, ver acumulado, % por ítem, avance general ponderado y alerta de "Mayor Cantidad Ejecutada".
- **Comparación Planeado vs. Real**: avance programado a la fecha vs. avance real + **desviación de cronograma** (adelanto/atraso).
- Helpers en `finance.ts`: `avancePonderado`, `desviacionCronograma`, `curvaAcumulada` (todos con `decimal.js`, con pruebas).
- La sección "Programación y avance" es ahora **una pantalla con pestañas** (Planeado · Avance · Comparación).

### Cambiado

- "Programación y avance" se **habilitó en el App Shell** (antes "pronto"/ruta huérfana).
- La **Curva S** de la pantalla de programación usa ahora `finance.curvaAcumulada` (precisión decimal) en vez de `number` nativo.
- `schedule.test.ts` ahora prueba el **código real** (`finance.curvaAcumulada`) en lugar de una función duplicada en el test.

---

## [v0.2.0] - 2026-06-29 — Cierre Hito 2: Presupuesto e Ítems

### Añadido

- **Módulo de Presupuesto** (`/contratos/[id]/presupuesto`): tabla de ítems **agrupada por capítulos**, con columnas código, descripción, unidad, cantidad, valor unitario, total y peso %. CRUD de ítems vía modal (crear/editar/eliminar) con permisos por rol (director/residente). Servicio `items.ts` con pruebas.
- KPI de Valor Total del Presupuesto (VTP) y **alerta de presupuesto excedido** vs. valor inicial del contrato.

### Cambiado

- El módulo "Presupuesto" se **habilitó en el App Shell** (antes estaba como "pronto" y la ruta quedaba huérfana).
- Los cálculos de VTP, total por ítem y peso porcentual ahora usan **`finance.ts` (`decimal.js`)** en vez de `number` nativo, cumpliendo la regla de precisión monetaria.

### Pendiente diferido

- Bloqueo de borrado de ítems con avances/costos vinculados (PRD §4): se hará en los Hitos 3 y 4, cuando existan esos registros.

---

## [v0.1.1] - 2026-06-29 — Refactor cliente-servidor y App Shell

### Cambiado

- **Servicios cliente-agnósticos (SSR):** se eliminó el cliente de Supabase singleton de navegador en los servicios (`auth`, `contracts`, `taxes`); ahora el cliente se **inyecta** como parámetro. Esto permite usarlos en Server Components (servidor) y en componentes de cliente. Nuevo hook `useSupabaseBrowser` para el cliente de navegador memorizado.
- **Dashboard en el servidor:** el listado de contratos (`/`) pasó a ser **Server Component** (carga datos en el servidor respetando RLS por cookies), con `loading.tsx` para el estado de carga.

### Añadido

- **App Shell** (`src/components/layout/AppShell.tsx` + `(dashboard)/layout.tsx`): sidebar colapsable con navegación de 2 niveles (global + contrato), barra superior con CTA, menú de usuario y cierre de sesión, y **drawer responsive** en móvil. Íconos con `lucide-react`. Reemplaza el `Navbar` por página.
- Estructura de módulos del contrato visible en el sidebar (Presupuesto, Costos, etc. marcados "pronto") para organizar la navegación antes de sumar módulos.

### Notas

- El **modo claro / campo** (toggle de tema) queda pendiente: requiere migrar las pantallas a tokens semánticos (hoy usan utilidades `neutral-*` fijas). Se hará como tarea previa a Hito 5.

---

## [v0.1.0] - 2026-06-29 — Cierre Hito 1

### Añadido

- **Autenticación:** registro (con rol y validación de contraseña ≥6), login y logout con Supabase Auth; protección de rutas vía `proxy.ts`.
- **Contratos:** listado en dashboard (estados carga/vacío/error), creación, **edición de metadatos** (`/contratos/[id]/editar`) y servicio `updateContract`.
- **Configuración tributaria:** AIU + IVA sobre utilidad y lista dinámica de deducciones por contrato.
- **Colaboradores:** invitar por rol y revocar acceso (RLS por membresía).
- **Pruebas (24 en verde):** integración de servicios `contracts`/`taxes` con cliente Supabase simulado (`src/test/mock-supabase.ts`), componente del formulario de contrato, y unitarias previas (auth + finance).

### Corregido

- Eliminada la ruta `/` duplicada (se borró la landing `src/app/page.tsx`; el dashboard es el home).
- Eliminado el cliente Supabase duplicado y sin uso (`src/lib/supabase.ts`); se estandariza en `@supabase/ssr`.
- Corregido `step` inválido en el input de IVA de la pantalla de configuración.

### Limitación conocida

- Invitar colaboradores requiere que el usuario invitado ya tenga cuenta (búsqueda por correo en `profiles`).

---

## [v0.1.0-alpha] - 2026-06-29

### Cambiado (Revisión de Supervisión Técnica)

- **Modelo de Acceso Multi-Rol:** Se reemplazó el control de acceso por propiedad (`user_id`) por uno basado en **membresía explícita**. Nueva tabla `contract_members`, función `is_contract_member()` (`SECURITY DEFINER`, anti-recursión), políticas RLS por pertenencia y trigger que registra al creador como `director`. Sin esto, residentes e interventores no podían acceder a los contratos.
- **Programación Planeada vs. Real:** Se agregó la tabla `schedule_entries` y los cálculos de "programado a la fecha" y "desviación de cronograma", habilitando la propuesta de valor central (sincronizar programación con avance real), que antes no tenía dónde persistirse.
- **Precisión Monetaria:** Se fijó como decisión de arquitectura vinculante el uso de una librería de decimales (`decimal.js`/`dinero.js`) para todo cálculo financiero en el frontend, evitando errores de coma flotante.
- **Modelo Financiero Cerrado:** Se creó `docs/specs/FINANCIAL_FORMULAS.md` como fuente única de verdad de los cálculos, con ejemplo numérico validado de extremo a extremo y contratos de funciones puras para pruebas. Reglas acordadas: **IVA 19% sobre la Utilidad del AIU**; los **componentes del AIU los ingresa el usuario**; las **estampillas y demás deducciones son una lista configurable** (`contract_deductions`) en lugar de un campo único. Se ajustó `tax_settings` (IVA por defecto 19%, se eliminaron los campos fijos de retenciones/estampillas) y se actualizó `PRODUCT_REQUIREMENTS.md` (§7 y §8).
- **Sistema de Diseño Accionable:** Se ampliaron las bases en `DESIGN_SYSTEM.md`: design tokens con theming (Modo Oscuro/Claro/Campo vía variables CSS), escala de espaciado/tipografía, patrón de tablas de datos densas, estados obligatorios por pantalla, **inventario de las 15 pantallas del MVP** (listas vs. pendientes) y checklist de entregables (handoff) para el UI.
- **Boceto Original Versionado:** Se incorporó la propuesta visual de Sprint 0 en `docs/design/Disenos-UI-EjecutaTrack-Sprint0.pdf` y se reconcilió con `DESIGN_SYSTEM.md`. Hallazgos: la tarjeta oscura del Login era una imagen de terceros (`ivyforms.com`), no un diseño propio → el Login se rehace en Modo Oscuro canónico; el formulario de Crear Contrato omite los campos Ubicación y Observaciones; y la navegación necesita un App Shell (sidebar) inexistente en el boceto.
- **Handoff de Diseño:** Se agregaron `docs/design/BRIEF_UI_Sprint1.md` (brief de 1 página con los entregables 1 y 2) y `docs/design/PROMPT_AppShell.md` (prompt autocontenido para diseñar el App Shell).
- **Trazabilidad:** Se reflejaron estos cambios en `PRODUCT_REQUIREMENTS.md` (gestión de colaboradores, módulo de programación, KPIs de desviación) y `ROADMAP.md` (Hitos 1 y 3).

### Configuración del Proyecto (Cierre del Hito 0)

- **Baseline limpio:** se reemplazó la plantilla de Create Next App por una landing propia de EjecutaTrack; metadata y `lang="es"` corregidos.
- **Fuentes sin dependencia remota:** se eliminó Google Fonts (`Geist`) y se adoptó **Inter local** vía `@fontsource-variable/inter`, alineado al sistema de diseño.
- **Precisión monetaria aplicada:** se agregó `decimal.js` y `src/lib/finance.ts` (primera función pura de cálculo) con pruebas (`src/lib/__tests__/finance.test.ts`) basadas en el ejemplo de `FINANCIAL_FORMULAS.md`. Se eliminó el smoke test que usaba `number` y contradecía la regla de precisión.
- **Integración Continua:** se agregó `.github/workflows/ci.yml` (lint + format:check + test:run + build en Node 22).
- **Calidad local:** Husky + lint-staged en pre-commit (ESLint/Prettier sobre archivos modificados).
- **Entorno:** se agregó `.env.example` (variables de Supabase) y se ajustó `.gitignore` para versionarlo.

### Base de Datos (Preparación Hito 1)

- **Migración inicial:** se agregó `supabase/migrations/20260629120000_init_ejecutatrack.sql` con las 11 tablas del modelo, RLS por membresía (funciones `SECURITY DEFINER` anti-recursión), triggers (`handle_new_user`, `handle_new_contract`, `updated_at`), grants e índices.
- **Guía de setup:** `supabase/README.md` con los pasos para crear el proyecto, aplicar el esquema (SQL Editor o CLI), configurar Auth, conectar `.env.local` y verificar.

### Añadido

- **Bases de Producto:** Creación de documentos conceptuales de negocio: `VISION.md`, `PRODUCT_REQUIREMENTS.md`, `ROADMAP.md` y `DESIGN_SYSTEM.md` (Sistema de Diseño).
- **Especificaciones y Calidad:** Establecimiento de `TEST_STRATEGY.md`, `QA_CHECKLIST.md` y la plantilla de especificaciones funcionales `docs/specs/SPEC_TEMPLATE.md`.
- **Definición de Ingeniería:** Redacción del documento `ARCHITECTURE.md` proponiendo la estructura de directorios modular en Next.js y el diseño del esquema de base de datos relacional PostgreSQL con Supabase, incluyendo políticas RLS y triggers de creación de perfiles.
- **Flujos de Trabajo:** Configuración de las plantillas de GitHub para Pull Requests (`PULL_REQUEST_TEMPLATE.md`) e Issues (`bug_report.md` y `feature_request.md`).
- **Documentación Base:** Creación del archivo `README.md` del repositorio con instrucciones organizativas del proyecto.

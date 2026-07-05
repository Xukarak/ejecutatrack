# CHANGELOG - EjecutaTrack

Todos los cambios notables en este proyecto serán documentados en este archivo. El formato está basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [v0.9.0] - 2026-07-05 — Cierre Hito 9: Tablero de Tareas

### Añadido

- **Tabla `tasks`** (`supabase/migrations/20260705000000_add_tasks.sql`, migración incremental):
  título, descripción, responsable (`profiles`), fecha límite, estado (`pendiente`/`en_progreso`/
  `bloqueada`/`cerrada`), RLS `is_contract_member` (mismo patrón que ítems/costos/subcontratistas).
- **Tablero de tareas** en la pantalla inicial (`/`, debajo del listado de contratos):
  `TaskBoard`/`TaskColumn`/`TaskCard`/`TaskFormModal` (`src/components/tasks/`). 4 columnas, cambio
  de estado con selector explícito (sin drag-and-drop), filtros por proyecto/mes/semana
  (mes y semana mutuamente excluyentes; proyecto combinable), responsive (tabs en móvil).
- `src/services/tasks.ts`: `getTasks` (cross-contrato, análogo a `getContracts`, RLS filtra),
  `getTasksByContract`, `createTask` (fuerza `status: 'pendiente'` y `created_by`), `updateTask`,
  `updateTaskStatus`, `deleteTask`.
- `src/lib/taskFilters.ts`: filtrado puro por proyecto/mes/semana (semana lunes-domingo).
- `getProfilesByIds` en `src/services/auth.ts` (resuelve nombres de responsables en lote).
- **Permisos:** cualquier miembro del contrato puede crear/editar/mover/eliminar cualquier tarea de
  ese contrato (tablero de coordinación interna, no financiero — sin gating de rol adicional).

### Pruebas y QA

- Nuevas pruebas de `services/tasks` (CRUD, estado forzado a `pendiente`, `created_by`) y
  `lib/taskFilters` (semana lunes-domingo, filtros combinables, derivación de meses/semanas). 119
  pruebas en verde. Lint, formato y build de producción en verde.
- **Verificado en vivo** contra Supabase real (migración aplicada): alta de tarea, selector de
  responsable poblado desde los miembros del contrato elegido, cambio de estado, edición (con el
  proyecto bloqueado a reasignación), eliminación, y el layout responsive (4 columnas en desktop,
  tabs por estado en móvil) — sin errores de consola.

---

## [v0.8.0] - 2026-07-05 — Cierre Hito 8: Automatización de Programación y Presupuesto

### Añadido

- **Avance físico mensualizado** (`AvanceTab.tsx`): nueva tabla de solo lectura "Ejecución mensual
  por ítem" con las mismas columnas de mes que la pestaña "Planeado", más fila de totales.
- `src/lib/periods.ts`: `generateMonthlyPeriods()` (extraída desde `programacion/page.tsx`, sin
  cambio de comportamiento) y nueva `agruparCantidadPorMes()`.
- **Carga masiva de presupuesto desde Excel** (`ImportarPresupuestoModal.tsx`, en la pestaña
  Presupuesto): botón "Descargar plantilla" (genera un `.xlsx` con columnas y hoja de unidades
  válidas) y "Importar desde Excel" (parseo + vista previa con filas válidas/inválidas + importación
  parcial de las válidas).
- `src/lib/importValidation.ts` (`validateImportRows`) y `createItems()` (alta en lote) en
  `src/services/items.ts`.
- Dependencia `xlsx` (SheetJS), cargada con `import()` dinámico — queda en un chunk aparte, no infla
  el bundle inicial de Presupuesto (~474 KB, verificado en `next build`).

### Seguridad

- La versión de `xlsx` del registro de npm tiene 2 vulnerabilidades sin parche explotables al
  parsear un archivo subido por el usuario (Prototype Pollution, ReDoS). Se instaló en su lugar la
  build corregida que SheetJS distribuye desde `cdn.sheetjs.com` (su canal oficial desde que
  dejaron de publicar los parches de seguridad en el registro de npm), confirmado con el usuario
  antes de instalar.

### Pruebas y QA

- Nuevas pruebas de `periods.ts` (generación de meses, agrupación por mes, límites y casos fuera de
  rango), `importValidation.ts` (fila válida, cada error, mezcla, array vacío) y `createItems`
  (inserción en lote, array vacío). 102 pruebas en verde.
- Lint, formato y build de producción en verde.
- **Verificado en vivo** contra Supabase real: la tabla "Ejecución mensual por ítem" coincide con
  los datos reales de avance; la importación de Excel (plantilla descargada, archivo con 1 fila
  válida + 1 con error) mostró la vista previa correcta y creó únicamente el ítem válido,
  actualizando el VTP — sin errores de consola.

---

## [v0.7.0] - 2026-07-04 — Cierre Hito 7: Reportes y Estabilización

### Añadido

- **Módulo de Reportes** (`/contratos/[id]/reportes`): vista previa ejecutiva del estado
  técnico-financiero del contrato con KPIs, presupuesto por capítulos, avance físico, costos por
  categoría, cortes de subcontratistas e impuestos/deducciones.
- **Exportación PDF en navegador** con `@react-pdf/renderer`, sin API route ni persistencia en
  Supabase Storage. El documento incluye nombre, código, cliente y fecha de generación.
- Servicio agregador `getReportData` (`src/services/reports.ts`) que reutiliza los servicios
  existentes protegidos por RLS de membresía.
- `src/lib/reportMetrics.ts`: extracción del wiring financiero compartido por Dashboard y Reportes,
  para que VTP, VEF, CRA, IVA, deducciones, utilidad neta y margen usen una sola fuente de verdad.
- Habilitada la entrada "Reportes" en el App Shell del contrato.
- Fuentes estáticas Inter (`public/fonts/inter-400.woff`, `public/fonts/inter-700.woff`) para
  embebido estable en el PDF.

### Corregido

- **QA PDF:** el proxy de autenticación interceptaba fuentes públicas `.woff` y las redirigía a
  `/login`, lo que podía romper el renderizado del PDF. `src/proxy.ts` ahora excluye assets de fuente
  (`woff`, `woff2`, `ttf`, `otf`) además de imágenes.
- El Dashboard Financiero ahora consume `computeContractMetrics` y `computeCostsByCategory`, evitando
  divergencias futuras entre Dashboard y Reportes.

### Pruebas y QA

- Nuevas pruebas de `getReportData` y `reportMetrics` cubren agregación de datos, contrato vacío,
  contrato inexistente, cálculos compartidos Dashboard/Reportes y totalización decimal por categoría.
- Verificado en vivo: navegación desde App Shell, KPIs coincidentes con Dashboard, responsive desktop
  y móvil sin overflow global, descarga manual del PDF y apertura correcta del archivo.
- Validaciones de cierre: lint, pruebas y build en verde.
- **Playwright instalado** (`@playwright/test`, `playwright.config.ts`) con los 2 flujos E2E de
  `TEST_STRATEGY.md` §1-D: `e2e/project-onboarding.spec.ts` (registro, contrato, 3 ítems de
  presupuesto cuadrados contra el valor inicial) y `e2e/technical-financial-record.spec.ts`
  (avance físico + costo real + Utilidad Neta consistente en el Dashboard). Nuevos scripts
  `test:e2e`, `test:e2e:ui` y `test:coverage` (con `@vitest/coverage-v8`) que exigía
  `TEST_STRATEGY.md` §3 y no existían.
- Excluidas las salidas generadas de Playwright (`playwright-report/`, `test-results/`) de
  ESLint y de la suite de Vitest (colisionaban por la extensión `.spec.ts` compartida).
- Job `e2e` nuevo en `.github/workflows/ci.yml` (aditivo, no modifica el job `quality`).
  **Pendiente:** los flujos E2E corren contra el proyecto de Supabase de desarrollo y hoy
  fallan por `email rate limit exceeded` al registrar usuarios de prueba — requiere
  desactivar "Confirm email" (o subir el límite de envío) en ese proyecto de Supabase antes
  de que el job quede en verde; se dejó con `continue-on-error: true` mientras tanto.

---

## [v0.6.1] - 2026-07-02 — Modificar/Eliminar en Subcontratistas y mejoras al laboratorio visual

### Añadido

- **Modificar y Eliminar** en las tablas de Subcontratistas y Cortes de Cobro (solo roles con
  permiso de edición). Los modales existentes se reutilizan en modo edición; al editar un corte,
  el subcontratista y el ítem no se reasignan (identidad del corte).
- **Guards de borrado:** no se puede eliminar un subcontratista con cortes registrados (la BD
  tiene `ON DELETE CASCADE` y los arrastraría en silencio), ni un corte en estado `pagado`
  (registro contable). Con pruebas (77 en verde). Verificado en vivo: guard bloqueó eliminar a un
  subcontratista con corte; eliminación exitosa de uno sin cortes; edición de corte con selects
  bloqueados y actualización correcta.
- La vista previa de sobre-cobro descuenta la propia cantidad del corte al editarlo (no se cuenta
  dos veces).

### Laboratorio visual (`/diseno-preview`) — revisión de supervisión

- **Corregido el mismo defecto del Hito 5:** la propuesta usaba 69 ocurrencias de colores fijos
  calibrados solo para fondo oscuro (`text-amber-100`, `text-emerald-200`, etc. — ilegibles en
  Claro/Campo). Migrados a los tokens semánticos `status-*`; la propuesta ahora funciona en los
  3 temas (verificado con capturas en Oscuro y Claro).
- Se agregó el **ThemeToggle** a los headers del laboratorio para evaluar la propuesta en
  cualquier tema con un clic.

---

## [v0.6.0] - 2026-07-01 — Cierre Hito 6: Subcontratistas y Cortes de Cobro

### Añadido

- **Módulo de Subcontratistas** (`/contratos/[id]/subcontratistas`): ficha (nombre, NIT/Cédula,
  especialidad, teléfono) y listado — `services/subcontractors.ts`.
- **Cortes de Cobro:** registro de actas parciales (subcontratista, ítem, cantidad, valor, fecha),
  checkbox de seguridad social verificada, y control de estado (Pendiente/Aprobado/Pagado/Rechazado)
  con badges reutilizando los tokens de estado ya existentes.
- **Guard de seguridad social:** `updatePaymentCutStatus` bloquea en la aplicación (mensaje claro en
  español) aprobar o pagar un corte sin seguridad social verificada, reforzando el constraint de BD
  `cut_requires_social_security`.
- **Alerta de sobre-cobro:** nuevo helper `finance.excedeCantidadEjecutada` (con pruebas) compara lo
  cobrado (cortes aprobados/pagados) de un subcontratista en un ítem contra el avance físico real
  ejecutado (`progress_reports`); se muestra en la lista y como vista previa al crear un corte, usando
  el token `status-alerta` (sin emoji, aprendizaje de la corrección del Hito 5).
- **Un ítem, un subcontratista:** el selector de ítems en "Nuevo Corte" solo ofrece ítems libres o
  ya asignados al subcontratista elegido; si se intenta guardar un ítem ya tomado por otro
  subcontratista, se bloquea con mensaje claro. Esto confirma que la alerta de sobre-cobro (evaluada
  por par subcontratista+ítem) es equivalente a evaluarla por ítem.
- Habilitado "Subcontratistas" en el App Shell (antes marcador "pronto").
- 12 pruebas nuevas (`finance.excedeCantidadEjecutada` + `services/subcontractors`), todas en verde.
- Construido con tokens semánticos desde el inicio — 0 clases fijas (`grep` verificado).
- **Verificado en vivo** contra Supabase real: alta de subcontratista, alta de corte con vista previa
  de sobre-cobro, bloqueo de aprobación sin seguridad social, aprobación exitosa tras verificar, y
  filtro de ítems por subcontratista — en Modo Oscuro y Claro, sin errores de consola.

---

## [v0.5.1] - 2026-07-01 — Correcciones de supervisión al Dashboard Financiero (Hito 5)

Revisión rigurosa del dashboard técnico-financiero (`/contratos/[id]/dashboard`, introducido sin
supervisión previa). Hallazgos verificados en vivo (capturas en los 3 temas) y corregidos:

### Corregido

- **Crítico — KPIs ilegibles en Modo Claro y Campo:** el dashboard usaba clases fijas (`text-white`,
  `bg-neutral-800`, etc.) en vez de tokens semánticos. Los valores de Costo Real Acumulado y Utilidad
  Neta eran texto blanco sobre tarjeta blanca (invisibles). Migrado a tokens; verificado en los 3 temas.
- **Alto — Violaba su propia especificación de precisión:** `dashboard.spec.md` exige cálculos con
  `decimal.js`, pero VTP/VEF/CRA y el total por categoría se calculaban con `number` nativo
  (`.reduce()`). Se extrajo `finance.calcularKPIsBase()` (con pruebas) y se usa también `finance.suma`
  para el CRA, el total por categoría y el total del donut.
- **Medio — Semáforo con emoji:** reemplazado por un badge con punto de color, consistente con el
  patrón de badges (`status-*-bg`/`status-*-text`) usado en el resto de la app. Se detectó y corrigió
  además un mismatch: el estado "Alerta" (amarillo) usaba el token gris de `planificacion` — se agregó
  un token `status-alerta` propio (3 temas) para los 3 estados del semáforo.
- **Medio — Fallback de IVA inconsistente:** la etiqueta mostraba `?? 19` mientras el cálculo usaba
  `?? 0`, pudiendo mostrar "19%" en pantalla mientras se cobraba $0 de IVA si `tax_settings` no
  cargaba. Ahora la UI muestra `financialMetrics.ivaPct`, el mismo valor usado en el cálculo (fuente
  única de verdad).
- **Menor:** eliminada la clase `bg-neutral-750` (no existe en Tailwind; el hover no generaba ningún
  estilo).

### Añadido

- `finance.calcularKPIsBase()` + 4 pruebas (incluye caso de arrastre de coma flotante 0.1+0.2) que
  cubren la derivación real de VTP/VEF/CRA usada por la pantalla — antes sin ningún test.
- Tokens `--color-status-alerta-bg/text` en los 3 temas.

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

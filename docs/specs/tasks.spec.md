# Especificación Funcional: Tablero de Tareas / Gestión de Actividades (v0.9.0 - Hito 9)

Un tablero estilo Trello/Asana, con tareas libres por contrato (no atadas al presupuesto), que aparece como una sección nueva en la pantalla inicial ("Mis contratos"), permitiendo coordinar pendientes de cualquier tipo entre los miembros de cada proyecto.

---

## 1. Información General

- **Funcionalidad:** Tablero de Tareas / Gestión de Actividades.
- **Responsable Técnico:** Equipo de desarrollo EjecutaTrack.
- **Fecha de Creación:** 2026-07-05.
- **Versión Objetivo:** v0.9.0.

---

## 2. Contexto y Objetivos

- **Descripción:** Ni `PRODUCT_REQUIREMENTS.md` ni `DESIGN_SYSTEM.md` contemplaban un módulo de tareas — es alcance nuevo, pedido para coordinar pendientes administrativos/operativos (no financieros) entre los miembros de un contrato, con visibilidad cruzada entre todos los proyectos del usuario.
- **Historias de Usuario (BDD):**

### Historia 1: Crear tarea libre en un contrato

- **Dado** que un usuario miembro de al menos un contrato está en `/` (Mis contratos),
- **Cuando** hace clic en "+ Nueva tarea" en la sección "Tablero de tareas" y completa título, descripción (opcional), contrato, responsable (miembro de ese contrato) y fecha límite (opcional),
- **Entonces** el sistema crea la tarea en estado `pendiente` y la muestra en la columna correspondiente del tablero.

### Historia 2: Cambiar el estado de una tarea (sin drag-and-drop)

- **Dado** que existe una tarea visible en el tablero,
- **Cuando** el usuario usa el selector de estado de la tarjeta para moverla a otra columna (Pendiente / En Progreso / Bloqueada / Cerrada),
- **Entonces** el sistema actualiza `status` y la tarjeta se re-renderiza en la columna nueva.

### Historia 3: Filtrar el tablero

- **Dado** que el usuario tiene tareas de varios contratos y meses,
- **Cuando** aplica un filtro por mes, semana (lunes-domingo) o proyecto (contrato),
- **Entonces** el tablero muestra únicamente las tareas cuya `due_date` cae en el rango elegido (mes o semana, mutuamente excluyentes entre sí) o cuyo contrato coincide con el proyecto elegido (combinable con mes o semana).

### Historia 4: Editar y eliminar una tarea

- **Dado** que el usuario es miembro del contrato de una tarea existente,
- **Cuando** abre la tarea y edita título/descripción/responsable/fecha, o la elimina (con confirmación),
- **Entonces** el sistema persiste el cambio o la elimina, sin restricción adicional de rol (ver §5 Permisos).

---

## 3. Especificaciones de Interfaz y Comportamiento (UI/UX)

- **Ruta de Acceso:** `/` (sección nueva, debajo del listado de contratos — sin ruta propia por contrato en esta v1; queda documentado como mejora futura).
- **Elementos Clave de la Pantalla:**
  - 4 columnas: Pendiente, En Progreso, Bloqueada, Cerrada.
  - Tarjeta de tarea: título, badge de estado, contrato, responsable (o "Sin asignar"), fecha límite (o "Sin fecha"), selector de cambio de estado.
  - Barra de filtros: Proyecto, Mes, Semana (selects simples).
  - Botón "+ Nueva tarea" y modal de creación/edición.
- **Estados de la Interfaz:**
  - **Carga:** skeleton de 4 columnas (`animate-pulse`).
  - **Vacío:** "No tienes tareas — crea la primera" con CTA al botón de creación.
  - **Éxito:** banner verde reutilizando el patrón existente de la app.
  - **Error:** banner rojo con el mensaje.
- **Comportamiento Responsive:** en desktop, 4 columnas lado a lado (grid); en móvil, tabs horizontales (una columna visible a la vez).

---

## 4. Diseño Técnico y Base de Datos

- **Tablas Involucradas:** `tasks` (nueva — ver migración `supabase/migrations/<timestamp>_add_tasks.sql`), `contracts`, `contract_members`, `profiles` (para nombre del responsable).
- **Modelo de Datos:** `Task`/`TaskStatus` en `src/types/schema.ts`. `assignee_id` referencia `profiles.id` (no `contract_members`) — se valida en la UI que el responsable elegido sea miembro del contrato de la tarea, sin FK compuesta en base de datos (simplificación de v1, ver riesgo abajo).
- **Servicio:** `src/services/tasks.ts` — `getTasks(client)` (cross-contrato, sin filtrar por contrato, análogo a `getContracts`, ya que RLS filtra automáticamente a los contratos del usuario), `getTasksByContract`, `createTask` (fuerza `status: 'pendiente'` y `created_by`), `updateTask`, `updateTaskStatus`, `deleteTask`.
- **Políticas RLS Aplicadas:** `is_contract_member(contract_id)` — mismo patrón que `contract_items`/`cost_records`/`subcontractors`: CRUD completo para cualquier miembro del contrato.
- **Riesgo aceptado:** sin FK compuesta entre `assignee_id` y `contract_members`, un cambio directo en la base de datos (fuera de la aplicación) podría en teoría asignar una tarea a alguien que ya no es miembro del contrato sin que la base de datos lo impida. Aceptable para un tablero interno de coordinación, no crítico financieramente.

---

## 5. Permisos

**Regla adoptada:** cualquier miembro del contrato puede crear, editar, mover de estado y eliminar cualquier tarea de ese contrato — paridad con el patrón RLS ya usado en ítems/costos/subcontratistas (sin gating adicional de rol como en Presupuesto/Programación, que sí restringen a `director`/`residente` por su impacto financiero/contractual). Es una decisión de producto explícita para un tablero interno de equipo, no financiero.

---

## 6. Criterios de Aceptación Funcionales

- [ ] Una tarea creada sin fecha límite es válida (la fecha es opcional; solo el título es obligatorio).
- [ ] El selector de responsable en el modal está limitado a los miembros del contrato elegido, y se recarga si el usuario cambia el contrato dentro del mismo modal.
- [ ] El filtro por semana usa semanas de lunes a domingo.
- [ ] Cualquier miembro del contrato puede crear/editar/mover/eliminar cualquier tarea de ese contrato.
- [ ] No hay drag-and-drop; el cambio de estado se hace con un control explícito (selector).
- [ ] El tablero muestra tareas de todos los contratos donde el usuario es miembro (vista cruzada), filtrable por proyecto.

---

## 7. Plan de Pruebas y Casos de Prueba

### Pruebas Unitarias / Integración (`src/services/__tests__/tasks.test.ts`)

- **Función:** `getTasks` / `getTasksByContract`
  - **Entrada:** cliente Supabase simulado con tareas de distintos contratos.
  - **Salida esperada:** `getTasks` no filtra por contrato (confía en RLS); `getTasksByContract('c1', ...)` sí agrega `.eq('contract_id', 'c1')`.
  - **Caso límite:** contrato sin tareas → `[]`.
- **Función:** `createTask`
  - **Entrada:** objeto de tarea sin `status`.
  - **Salida esperada:** siempre inserta con `status: 'pendiente'` y `created_by` desde el usuario autenticado.
- **Función:** `updateTaskStatus` / `deleteTask`
  - **Entrada:** id de tarea + nuevo estado / solicitud de borrado.
  - **Salida esperada:** `update({ status })` con el valor correcto / operación `delete` registrada.

### Pruebas de Componentes

- **Componente:** `TaskFormModal`
  - **Acción:** Hacer clic en "Guardar" con el título vacío.
  - **Comportamiento esperado:** se muestra el error y no se llama al servicio de creación.

### Pruebas de Integración y E2E

- **Flujo:** Crear una tarea, moverla por las 4 columnas, filtrar por proyecto/mes/semana, editar y eliminarla — verificado manualmente en el navegador (QA funcional), sin flujo Playwright dedicado en esta v1.

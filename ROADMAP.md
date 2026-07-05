# ROADMAP.md — EjecutaTrack

El desarrollo de EjecutaTrack se estructurará de forma incremental a través de hitos de versión, lo que nos permitirá probar, auditar y validar cada módulo funcional de manera controlada bajo la metodología SDD y BDD.

---

## Hito 0: Setup Profesional (Sprint 0)

- **Objetivo:** Sentar las bases del repositorio, definir la arquitectura del sistema, el modelo relacional de la base de datos, configurar los estándares de linter/formatter y documentar los procesos del equipo de desarrollo.
- **Estado:** Completado.
- **Entregables:**
  - Estructura documental básica (`README.md`, `VISION.md`, `PRODUCT_REQUIREMENTS.md`, `ROADMAP.md`).
  - `ARCHITECTURE.md` (modelo relacional, RLS por membresía, triggers) y `docs/specs/FINANCIAL_FORMULAS.md` (modelo financiero).
  - Sistema de diseño (`DESIGN_SYSTEM.md`) con tokens, inventario de pantallas y brief/prompt de handoff en `docs/design/`.
  - Guías de testing y QA (`TEST_STRATEGY.md`, `QA_CHECKLIST.md`).
  - Plantillas de control (`SPEC_TEMPLATE.md`, `PULL_REQUEST_TEMPLATE.md`, `bug_report.md`, `feature_request.md`).
  - **Baseline de código:** scaffold Next.js limpio (landing propia, metadata e idioma `es`, fuente Inter local), `decimal.js` + primera función pura de cálculo con pruebas, CI (`.github/workflows/ci.yml`), `.env.example` y pre-commit con Husky + lint-staged. Build, lint, formato y tests en verde.

---

## Hito 1: Autenticación, Contratos y Configuración Tributaria (v0.1.0)

- **Objetivo:** Implementar la base de usuarios de la aplicación, permitir el registro/login/logout, la creación de fichas de contratos de obra y la parametrización de sus impuestos/deducciones específicos.
- **Estado:** Completado.
- **Alcance:**
  - Login y registro con Supabase Auth.
  - Tablero central con listado de contratos a los que el usuario pertenece.
  - Formulario de creación **y edición** de contrato (Nombre, cliente, valor inicial, fechas, ubicación, observaciones).
  - Panel de configuración de impuestos/deducciones (Retenciones, estampillas, IVA, AIU) por contrato.
  - Gestión de colaboradores: invitar usuarios por rol (residente, interventor, contratista) y revocar acceso.
  - RLS (Row Level Security) por **membresía** activo en Supabase (ver `ARCHITECTURE.md` §4).
- **Hito de cierre:** Un usuario registrado puede crear su contrato, parametrizar sus retenciones e impuestos, invitar a un colaborador, y visualizarlo en una lista segura. ✅ Verificado en vivo contra Supabase.
- **Pruebas:** unitarias (validadores auth + cálculos `finance`), integración de servicios (`contracts`, `taxes`) con cliente Supabase simulado, y de componente (formulario de contrato). 24 pruebas en verde.
- **Limitación conocida:** invitar colaboradores solo funciona si el usuario invitado ya tiene cuenta (se busca por correo en `profiles`). La invitación a correos sin cuenta queda como mejora futura.

---

## Hito 2: Presupuesto e Ítems de Obra (v0.2.0)

- **Objetivo:** Permitir al usuario estructurar el presupuesto detallado de su contrato organizándolo en capítulos e ítems específicos.
- **Estado:** Completado.
- **Alcance:**
  - Creación manual de capítulos de obra (campo capítulo + agrupación en la tabla).
  - Creación manual de ítems (Código, descripción, unidad, cantidad contratada, valor unitario).
  - Cálculo automático de valor total por ítem y peso porcentual presupuestal (con `finance.ts`/`decimal.js`).
  - Edición y eliminación de ítems.
  - Módulo accesible desde el App Shell (sidebar del contrato) y servicio `items.ts` con pruebas.
- **Hito de cierre:** El usuario puede visualizar la tabla completa de presupuesto agrupada por capítulos, con KPI de VTP y alerta cuando la suma de ítems supera el valor inicial del contrato.
- **Pendiente diferido:** el bloqueo de borrado de ítems con avances físicos o costos vinculados (PRD §4) se implementará al construir esos módulos (Hitos 3 y 4), ya que esos registros aún no existen.

---

## Hito 3: Programación y Avance Físico en Campo (v0.3.0)

- **Objetivo:** Definir la programación planeada del contrato y habilitar al equipo técnico en campo (ingenieros residentes) para reportar el avance físico real, permitiendo el cruce planeado vs. real.
- **Estado:** Completado.
- **Alcance:**
  - Programación planeada por ítem distribuida en periodos mensuales (grilla + Curva S).
  - Reporte de avance por ítem con fecha y cantidad ejecutada (`progress_reports`, servicio `progress.ts`).
  - Cantidad acumulada ejecutada y alerta de excedente ("Mayor Cantidad Ejecutada").
  - Porcentaje de avance por ítem y avance físico general ponderado (`finance.ts`/`decimal.js`).
  - Avance programado a la fecha y desviación de cronograma (planeado vs. real).
  - Una pantalla con pestañas **Planeado · Avance · Comparación**, accesible desde el App Shell.
- **Hito de cierre:** El usuario reporta avance físico, ve el avance general ponderado y lo compara contra la programación (desviación de cronograma). Pruebas de `finance` (curva, ponderado, desviación) y `progress` en verde.

---

## Hito 4: Registro de Costos Reales de Proyecto (v0.4.0)

- **Objetivo:** Centralizar el control de egresos de la obra para permitir el diagnóstico financiero del proyecto.
- **Estado:** Completado.
- **Alcance:**
  - Registro de egresos clasificados en categorías (servicio `costs.ts`, validación valor > 0).
  - Posibilidad de asociar un egreso a un ítem del presupuesto (para medición de costos directos específicos).
  - Listado y filtrado de egresos por fecha y categoría.
  - Costo Real Acumulado (CRA) calculado con `finance.suma` (precisión decimal) y enlazado en el App Shell.
  - Guard de integridad: no se puede eliminar un ítem del presupuesto con avances o costos vinculados (PRD §4).
- **Hito de cierre:** El sistema consolida la sumatoria de costos reales totales del contrato. Pruebas de `costs` y del guard de `items` en verde.

---

## Hito 5: Dashboard Técnico-Financiero (v0.5.0)

- **Objetivo:** Proveer la interfaz central de diagnóstico para el Director de Proyecto, cruzando el avance real vs. el costo real y la rentabilidad del contrato.
- **Estado:** Completado (con correcciones de supervisión aplicadas — ver CHANGELOG v0.5.1).
- **Alcance:**
  - Indicadores principales de salud de la obra: Valor Contractual, Valor Ejecutado Físico, Costos Reales Totales, Utilidad Bruta y Utilidad Neta estimada — todo con precisión decimal (`finance.calcularKPIsBase`).
  - Margen de rentabilidad en porcentaje.
  - Gráfico de barra: Presupuesto base vs. Ejecutado vs. Costos Reales.
  - Gráfico de pastel (donut): Costos clasificados por categorías.
  - Semáforo de rentabilidad (Verde: Saludable, Amarillo: Alerta, Rojo: Pérdida) como badge tematizado.
- **Hito de cierre:** El director puede visualizar con precisión matemática el margen neto actual del proyecto, en los 3 temas (Oscuro/Claro/Campo). Pruebas de `calcularKPIsBase` y de las fórmulas del dashboard en verde.

---

## Hito 6: Cortes y Control de Subcontratistas (v0.6.0)

- **Objetivo:** Administrar los pagos parciales a los subcontratistas vinculando sus cobros al avance real registrado en la obra y auditando la seguridad social.
- **Estado:** Completado (pendiente verificación visual en vivo).
- **Alcance:**
  - Módulo de subcontratistas (Nombre, NIT/Cédula, especialidad, contacto) — `services/subcontractors.ts`.
  - Registro de actas/cortes de cobro (Subcontratista, ítem de obra, cantidad, valor, fecha).
  - Checkbox de verificación de seguridad social por corte.
  - Control de estados del corte: _Pendiente_, _Aprobado_, _Pagado_, _Rechazado_ (badges reutilizando los tokens de estado existentes).
  - Advertencia visual (`finance.excedeCantidadEjecutada`) si lo cobrado (confirmado) por un subcontratista en un ítem supera el avance físico real ejecutado — tanto en la lista como en vista previa al crear un corte.
- **Hito de cierre:** El sistema bloquea (app + constraint de BD `cut_requires_social_security`) aprobar o pagar un corte sin seguridad social verificada, y advierte visualmente el sobre-cobro. 12 pruebas nuevas en verde (`finance` + `services/subcontractors`).
- **Regla de negocio confirmada:** un ítem de obra solo puede estar ligado a un subcontratista. El formulario de "Nuevo Corte" filtra el selector de ítems (solo libres o ya asignados al subcontratista elegido) y bloquea al guardar si se intenta reasignar un ítem ya tomado por otro. Con esta regla, la alerta de sobre-cobro por par subcontratista+ítem es equivalente a evaluarla por ítem.

---

## Hito 7: Reportes y Estabilización (v0.7.0)

- **Objetivo:** Permitir la descarga de reportes y estabilizar la suite de pruebas.
- **Estado:** Completado (E2E implementado, pendiente de validar en verde — ver nota).
- **Alcance:**
  - Exportación del estado técnico-financiero del contrato a PDF desde el navegador.
  - Vista previa con KPIs, presupuesto, avance físico, costos, cortes de subcontratistas e impuestos/deducciones.
  - Reutilización de métricas compartidas con Dashboard para evitar divergencias de precisión.
  - Estabilización de assets públicos del PDF (fuentes fuera del proxy de autenticación).
  - Pruebas de integración/unitarias para agregación de reportes y métricas compartidas.
  - Playwright instalado; los 2 flujos E2E de `TEST_STRATEGY.md` §1-D implementados
    (`e2e/project-onboarding.spec.ts`, `e2e/technical-financial-record.spec.ts`) e
    integrados como job aparte (`e2e`) en `.github/workflows/ci.yml`.
- **Hito de cierre:** Reporte PDF descargado y abierto correctamente en QA funcional; navegación, responsive, lint, tests unitarios/integración y build en verde.
- **Nota (E2E):** los 2 flujos E2E corren contra el proyecto de Supabase de desarrollo y
  hoy están bloqueados por el límite de envío de emails de confirmación de esa cuenta
  (`email rate limit exceeded` al registrar usuarios de prueba). El job `e2e` del CI se
  dejó con `continue-on-error: true` hasta desactivar "Confirm email" (o subir el límite)
  en Authentication → Providers → Email del proyecto de Supabase usado para pruebas.

---

## Hito 8: Automatización de Programación y Presupuesto (v0.8.0)

- **Objetivo:** Reducir la carga manual de datos en Programación y Presupuesto, dos de los módulos
  con mayor volumen de digitación.
- **Estado:** Completado.
- **Alcance:**
  - Avance físico real mensualizado: la pestaña "Avance real" ahora agrupa la ejecución en los
    mismos períodos mensuales que ya usa "Planeado" (`generateMonthlyPeriods`, extraída a
    `src/lib/periods.ts`), agregando una tabla de solo lectura "Ejecución mensual por ítem".
  - Carga masiva de presupuesto desde Excel: plantilla `.xlsx` descargable, subida y parseo 100% en
    el navegador (`xlsx`/SheetJS vía `import()` dinámico, igual patrón que el PDF del Hito 7),
    validación por fila (`validateImportRows`) e importación parcial (solo las filas válidas, con
    resumen de las omitidas). Nueva función `createItems` (alta en lote).
- **Hito de cierre:** lint, 102 pruebas y build en verde; `xlsx` confirmado en un chunk aparte
  (~474 KB) fuera del bundle inicial de Presupuesto. ✅ Verificado en vivo contra Supabase real: la
  tabla "Ejecución mensual por ítem" coincide con los datos reales de avance, y la importación de
  Excel (plantilla, subida, vista previa con 1 fila válida + 1 con error, importación parcial)
  creó el ítem correctamente y actualizó el VTP.
- **Nota de seguridad:** la versión de `xlsx` publicada en el registro de npm tiene 2 vulnerabilidades
  sin parche (Prototype Pollution y ReDoS) explotables justo al parsear un archivo subido. Se instaló
  en su lugar la build corregida distribuida por SheetJS en `cdn.sheetjs.com` (canal oficial desde
  que dejaron de publicar los parches en npm), confirmado con el usuario antes de instalar.

---

## Hito 9: Tablero de Tareas / Gestión de Actividades (v0.9.0)

- **Objetivo:** Coordinar pendientes administrativos/operativos (no financieros) entre los
  miembros de cada contrato, con visibilidad cruzada entre todos los proyectos. Alcance nuevo, no
  contemplado en `PRODUCT_REQUIREMENTS.md`/`DESIGN_SYSTEM.md` originales.
- **Estado:** Completado.
- **Alcance:**
  - Tabla `tasks` nueva (migración incremental `supabase/migrations/20260705000000_add_tasks.sql`),
    RLS `is_contract_member` (CRUD completo para cualquier miembro del contrato).
  - Tareas libres por contrato: título, descripción, responsable (miembro del contrato), fecha
    límite opcional. 4 estados: Pendiente / En Progreso / Bloqueada / Cerrada, sin drag-and-drop
    (cambio de estado vía selector explícito).
  - Sección nueva "Tablero de tareas" en la pantalla inicial (`/`), debajo del listado de
    contratos — vista cruzada entre todos los proyectos del usuario.
  - Filtros por proyecto, mes o semana (lunes-domingo; mes y semana mutuamente excluyentes,
    proyecto combinable con cualquiera de los dos), lógica pura en `src/lib/taskFilters.ts`.
  - Responsive: 4 columnas en desktop, tabs horizontales en móvil.
- **Hito de cierre:** lint, 119 pruebas y build en verde. ✅ Verificado en vivo contra Supabase real
  (migración `tasks` ya aplicada): creación de tarea, selector de responsable poblado desde los
  miembros del contrato, cambio de estado, edición (proyecto bloqueado a reasignación), eliminación,
  y el layout responsive (4 columnas en desktop, tabs por estado en móvil) — sin errores de consola.

---

## Lanzamiento Oficial (v1.0.0)

- **Objetivo:** Despliegue estable y oficial para uso de clientes en producción.
- **Alcance:**
  - Despliegue productivo en Vercel con base de datos productiva de Supabase.
  - Documentación de uso y manual básico del usuario.
  - Configuración de logs, monitoreo de errores y políticas finales de seguridad.

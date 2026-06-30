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
- **Alcance:**
  - Indicadores principales de salud de la obra: Valor Contractual, Valor Ejecutado Físico, Costos Reales Totales, Utilidad Bruta y Utilidad Neta estimada.
  - Margen de rentabilidad en porcentaje.
  - Gráfico de barra: Presupuesto base vs. Costos Reales.
  - Gráfico de pastel: Costos clasificados por categorías.
  - Alertas visuales de rentabilidad (Verde: Saludable, Amarillo: Alerta, Rojo: Pérdida).
- **Hito de cierre:** El director puede visualizar con precisión matemática el margen neto actual del proyecto.

---

## Hito 6: Cortes y Control de Subcontratistas (v0.6.0)

- **Objetivo:** Administrar los pagos parciales a los subcontratistas vinculando sus cobros al avance real registrado en la obra y auditando la seguridad social.
- **Alcance:**
  - Módulo de subcontratistas (Nombre, NIT/Cédula, contacto).
  - Registro de actas/cortes de cobro (Subcontratista, ítem de obra, cantidad que cobra).
  - Validación del estado de pago de la planilla de seguridad social del mes corriente.
  - Control de estados del corte: _Pendiente_, _Aprobado_, _Pagado_, _Rechazado_.
  - Advertencia visual si el subcontratista cobra más cantidades de las que realmente han sido reportadas como ejecutadas en campo.
- **Hito de cierre:** El sistema restringe la aprobación de pagos si no hay verificación de planilla de seguridad social o si el cobro excede la ejecución.

---

## Hito 7: Reportes y Estabilización (v0.7.0)

- **Objetivo:** Permitir la descarga de reportes y estabilizar la suite de pruebas.
- **Alcance:**
  - Exportación del estado del contrato a formato PDF o CSV/Excel.
  - Pruebas de integración y End-to-End en flujos clave (Login, Creación de Contrato, Carga de Avances y Costos).
- **Hito de cierre:** Suite de pruebas del MVP al 100% en verde.

---

## Lanzamiento Oficial (v1.0.0)

- **Objetivo:** Despliegue estable y oficial para uso de clientes en producción.
- **Alcance:**
  - Despliegue productivo en Vercel con base de datos productiva de Supabase.
  - Documentación de uso y manual básico del usuario.
  - Configuración de logs, monitoreo de errores y políticas finales de seguridad.

# CHANGELOG - EjecutaTrack

Todos los cambios notables en este proyecto serán documentados en este archivo. El formato está basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [v0.1.0-alpha] - 2026-06-29

### Cambiado (Revisión de Supervisión Técnica)
* **Modelo de Acceso Multi-Rol:** Se reemplazó el control de acceso por propiedad (`user_id`) por uno basado en **membresía explícita**. Nueva tabla `contract_members`, función `is_contract_member()` (`SECURITY DEFINER`, anti-recursión), políticas RLS por pertenencia y trigger que registra al creador como `director`. Sin esto, residentes e interventores no podían acceder a los contratos.
* **Programación Planeada vs. Real:** Se agregó la tabla `schedule_entries` y los cálculos de "programado a la fecha" y "desviación de cronograma", habilitando la propuesta de valor central (sincronizar programación con avance real), que antes no tenía dónde persistirse.
* **Precisión Monetaria:** Se fijó como decisión de arquitectura vinculante el uso de una librería de decimales (`decimal.js`/`dinero.js`) para todo cálculo financiero en el frontend, evitando errores de coma flotante.
* **Modelo Financiero Cerrado:** Se creó `docs/specs/FINANCIAL_FORMULAS.md` como fuente única de verdad de los cálculos, con ejemplo numérico validado de extremo a extremo y contratos de funciones puras para pruebas. Reglas acordadas: **IVA 19% sobre la Utilidad del AIU**; los **componentes del AIU los ingresa el usuario**; las **estampillas y demás deducciones son una lista configurable** (`contract_deductions`) en lugar de un campo único. Se ajustó `tax_settings` (IVA por defecto 19%, se eliminaron los campos fijos de retenciones/estampillas) y se actualizó `PRODUCT_REQUIREMENTS.md` (§7 y §8).
* **Sistema de Diseño Accionable:** Se ampliaron las bases en `DESIGN_SYSTEM.md`: design tokens con theming (Modo Oscuro/Claro/Campo vía variables CSS), escala de espaciado/tipografía, patrón de tablas de datos densas, estados obligatorios por pantalla, **inventario de las 15 pantallas del MVP** (listas vs. pendientes) y checklist de entregables (handoff) para el UI.
* **Trazabilidad:** Se reflejaron estos cambios en `PRODUCT_REQUIREMENTS.md` (gestión de colaboradores, módulo de programación, KPIs de desviación) y `ROADMAP.md` (Hitos 1 y 3).

### Añadido
* **Bases de Producto:** Creación de documentos conceptuales de negocio: `VISION.md`, `PRODUCT_REQUIREMENTS.md`, `ROADMAP.md` y `DESIGN_SYSTEM.md` (Sistema de Diseño).
* **Especificaciones y Calidad:** Establecimiento de `TEST_STRATEGY.md`, `QA_CHECKLIST.md` y la plantilla de especificaciones funcionales `docs/specs/SPEC_TEMPLATE.md`.
* **Definición de Ingeniería:** Redacción del documento `ARCHITECTURE.md` proponiendo la estructura de directorios modular en Next.js y el diseño del esquema de base de datos relacional PostgreSQL con Supabase, incluyendo políticas RLS y triggers de creación de perfiles.
* **Flujos de Trabajo:** Configuración de las plantillas de GitHub para Pull Requests (`PULL_REQUEST_TEMPLATE.md`) e Issues (`bug_report.md` y `feature_request.md`).
* **Documentación Base:** Creación del archivo `README.md` del repositorio con instrucciones organizativas del proyecto.

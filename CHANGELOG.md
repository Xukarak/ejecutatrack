# CHANGELOG - EjecutaTrack

Todos los cambios notables en este proyecto serán documentados en este archivo. El formato está basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

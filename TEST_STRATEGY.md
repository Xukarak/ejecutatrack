# TEST_STRATEGY.md — Estrategia de Pruebas de EjecutaTrack

Este documento define la estrategia, las políticas y las herramientas de aseguramiento de calidad técnico aplicadas al desarrollo de **EjecutaTrack**.

---

## 1. Niveles de Pruebas

Para garantizar que el cálculo de rentabilidades, acumulados de avance físico y validaciones de seguridad social sean correctos, implementaremos cuatro niveles de prueba:

### A. Pruebas Unitarias (Unit Testing)
* **Objetivo:** Verificar la lógica de negocio pura, helpers matemáticos, utilidades de fecha y validaciones aisladas de efectos secundarios.
* **Herramienta:** **Vitest**
* **Ejemplos obligatorios a probar:**
  - Cálculo del peso porcentual de un ítem.
  - Cálculo del porcentaje de avance de un ítem y ponderado del contrato.
  - Cálculo de utilidad bruta, deducciones fiscales (IVA, ICA, retenciones, estampillas) y utilidad neta.
  - Validador de formato de email y contraseñas.

### B. Pruebas de Componentes (Component Testing)
* **Objetivo:** Asegurar que los componentes de la interfaz de usuario respondan adecuadamente a las interacciones del usuario, rendericen los estados correctos y no presenten errores de visualización.
* **Herramientas:** **Vitest** + **React Testing Library** + **happy-dom** o **jsdom**
* **Ejemplos obligatorios a probar:**
  - `Button`: Comportamientos en estados hover, active, loading y disabled.
  - `Input`: Renderizado de mensajes de error de validación.
  - `Table` (Presupuesto): Representación correcta de columnas de valor unitario formateadas y pesos porcentuales.
  - Formulario de creación de Contrato: Captura y envío de datos del formulario.

### C. Pruebas de Integración (Integration Testing)
* **Objetivo:** Verificar el correcto flujo de datos y comunicación entre el frontend de Next.js y los servicios backend o SDK de Supabase.
* **Herramientas:** **Vitest** + mocks del cliente de Supabase (o bases de datos en memoria / mocks de red como **MSW - Mock Service Worker**).
* **Ejemplos obligatorios a probar:**
  - Flujo de registro y login: Persistencia de sesión de usuario y lectura de perfiles.
  - Formulario de egresos guardando datos reales en la base de datos de manera correcta.

### D. Pruebas de Extremo a Extremo (End-to-End Testing)
* **Objetivo:** Simular los flujos de trabajo críticos de un usuario real en el navegador, validando rutas protegidas, redirecciones y flujos completos.
* **Herramienta:** **Playwright**
* **Ejemplos obligatorios a probar:**
  - **Flujo E2E de inicio de proyecto:**
    1. Usuario se registra.
    2. Crea un contrato con valor inicial.
    3. Carga 3 ítems al presupuesto.
    4. Verifica que el valor presupuestado total coincida con el inicial del contrato.
  - **Flujo E2E de registro técnico-financiero:**
    1. Inicia sesión.
    2. Registra un avance físico en el ítem 1.
    3. Registra un egreso de mano de obra asociado.
    4. Abre el Dashboard del contrato y valida que la Utilidad Neta calculada sea matemáticamente consistente.

---

## 2. Cobertura Mínima Requerida

* **Código de Cálculos Financieros y Reglas de Negocio:** 100% de cobertura de pruebas unitarias.
* **Componentes de UI Compartidos (`src/components/ui`):** 90% de cobertura.
* **Flujos Críticos de Negocio:** 100% cubiertos mediante pruebas de integración o E2E (definidas en la sección 1-D).

---

## 3. Configuración del Entorno de Pruebas

Los scripts de pruebas se configurarán en `package.json` de la siguiente manera:

* `npm run test`: Ejecuta Vitest en modo observador (watch mode).
* `npm run test:run`: Ejecuta Vitest una sola vez (ideal para CI/CD).
* `npm run test:coverage`: Ejecuta Vitest generando reporte de cobertura LCOV.
* `npm run test:e2e`: Levanta la aplicación localmente y ejecuta la suite de Playwright.

---

## 4. Integración Continua (GitHub Actions)

Toda Pull Request abierta hacia las ramas `develop` o `main` disparará un workflow de integración continua (`ci.yml`) que ejecutará automáticamente:

1. **Revisión Estática (Linter):** `npm run lint` para detectar errores de estilo o TypeScript mal implementado.
2. **Pruebas Unitarias y de Componentes:** `npm run test:run` para asegurar que las pruebas pasen satisfactoriamente.
3. **Build de Producción:** `npm run build` para asegurar que el proyecto compile de forma limpia sin errores de TypeScript.

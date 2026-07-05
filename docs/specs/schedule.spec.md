# Especificación Funcional: Cronograma y Curva S Planeada (v0.3.0)

Este documento define la especificación para el módulo de programación de obra y la visualización de la Curva S de avance planeado acumulado (**Hito 3**).

---

## 1. Información General

- **Funcionalidad:** Programación de cantidades por mes para cada ítem de presupuesto, cálculo de acumulados mensuales y renderizado de la Curva S planeada.
- **Issue Relacionado:** #18, #19, #20
- **Responsable Técnico:** Integrante 2 / Integrante 3
- **Versión Objetivo:** v0.3.0-alpha

---

## 2. Historias de Usuario (BDD)

### Historia 1: Distribución Mensual de Cantidades

- **Dado** que un `director` o `residente` está en la sección de "Programación" de un contrato,
- **Cuando** visualiza la grilla de cronograma estructurada en columnas mensuales (desde la fecha de inicio del contrato hasta la fecha de finalización),
- **Entonces** puede ingresar la cantidad planeada (`planned_quantity`) para cada ítem de obra en cada mes específico.
- **Y** el sistema valida que la suma de las cantidades mensuales programadas para un ítem **no sea mayor** a la cantidad contratada total de dicho ítem en el presupuesto.

### Historia 2: Visualización de Curva S Planeada (Lógica Acumulada)

- **Dado** que un usuario miembro del contrato (cualquier rol) ingresa a la pestaña "Curva S",
- **Cuando** el sistema carga los datos de programación,
- **Entonces** calcula de forma secuencial mes a mes:
  1. El costo o valor programado mensual del periodo $M$:
     $$\text{Valor Programado}_M = \sum (\text{planned\_quantity}_{i, M} \times \text{unit\_value}_i)$$
  2. El valor programado acumulado a la fecha:
     $$\text{Valor Programado Acumulado}_M = \sum_{t \le M} \text{Valor Programado}_t$$
  3. El avance porcentual programado acumulado:
     $$\text{Avance Programado Acumulado}_M (\%) = \frac{\text{Valor Programado Acumulado}_M}{\text{VTP}} \times 100$$
- **Y** renderiza un gráfico de línea continua (Curva S) mostrando el avance acumulado desde el mes de inicio (generalmente 0%) hasta el mes final de obra.

### Historia 3: Restricciones de Permisos (Lectura vs Escritura)

- **Dado** que un `interventor` o `contratista` visualiza la grilla de programación,
- **Entonces** las casillas de texto para ingresar cantidades están deshabilitadas (`readonly`) y el botón de guardar está oculto, permitiendo únicamente auditar la Curva S y las cantidades distribuidas sin modificarlas.

### Historia 4: Avance Real Mensualizado (Hito 8)

- **Dado** que un usuario miembro del contrato ingresa a la pestaña "Avance real",
- **Cuando** el sistema carga los reportes de avance físico (`progress_reports`),
- **Entonces** los agrupa según los mismos períodos mensuales que ya usa la pestaña "Planeado" (generados por `generateMonthlyPeriods` desde `contract.start_date`/`end_date`) y muestra, para cada ítem, la cantidad ejecutada por mes además del acumulado histórico total ya existente.
- **Y** el usuario puede identificar en qué mes se ejecutó cada cantidad reportada, sin perder la vista acumulada total que ya existía.
- **Y** un reporte cuya fecha caiga fuera del rango de meses del contrato no aparece en ninguna columna mensual, pero sigue sumando al acumulado histórico total (no se pierde información).

---

## 3. Especificaciones de Interfaz y Comportamiento (UI/UX)

- **Ruta de Next.js:** `/contratos/[id]/programacion` (Protegida)
- **Componentes Visuales:**
  - **Grilla del Cronograma:** Tabla interactiva horizontal.
    - Filas: Ítems del presupuesto (Código, Descripción, Cantidad contractual, Unidad).
    - Columnas: Un encabezado por mes (ej. _Julio 2026_, _Agosto 2026_).
    - Celdas: Inputs numéricos de entrada rápida.
  - **Gráfico de Curva S:** Renderizado utilizando una librería nativa ligera (ej. `recharts` o SVG puro estilizado si no hay librerías externas) para ilustrar la tendencia de ejecución planeada mes a mes.
  - **Botón Guardar:** Ubicado al pie para enviar y registrar la grilla en la tabla transaccional `schedule_entries` de Supabase.

---

## 4. Diseño Técnico y Base de Datos

- **Mapeo de Datos:**
  - Las celdas de la grilla se guardan en la tabla `schedule_entries`.
  - Cada entrada tiene `period_start` (primer día del mes programado) y `period_end` (último día de ese mes).
- **Aislamiento RLS:**
  - Lectura: Permitido a cualquier miembro del contrato.
  - Escritura: Restringido a directores y residentes de obra.
- **Fórmula de la Curva S Planeada:**
  - Corresponde a la fórmula detallada en `FINANCIAL_FORMULAS.md` §4.
- **Generación de meses (Hito 8):** `generateMonthlyPeriods(startDate, endDate)` (`src/lib/periods.ts`)
  reemplaza la lógica que antes vivía inline en la página de Programación — sin cambio de
  comportamiento, solo extracción para reutilizarla también en el avance real.
- **Agrupación de avance por mes (Hito 8):** `agruparCantidadPorMes(reports, months)`
  (`src/lib/periods.ts`) agrupa `progress_reports` por el `PeriodMonth` en el que cae su
  `report_date` (comparación de strings ISO `'YYYY-MM-DD'`, igual criterio que ya usa
  `ComparacionTab.tsx` para "programado a la fecha").

---

## 5. Criterios de Aceptación

1. **Precisión Matemática:** El cálculo acumulado del avance programado coincide exactamente con las fórmulas definidas.
2. **Validación de Límites:** El sistema emite alertas preventivas si el usuario intenta programar más de la cantidad contractual de un ítem.
3. **Calidad:** Pasa ESLint, Prettier y Vitest.
4. **Avance mensualizado (Hito 8):** el agrupamiento mensual del avance real usa exactamente los
   mismos límites de mes (`period_start`/`period_end` de cada `PeriodMonth`) que la programación
   planeada, garantizando que ambas grillas sean comparables columna a columna.

### Mejoras futuras (fuera de alcance)

- Curva "Real" superpuesta a la Curva S planeada en la pestaña "Comparación", reutilizando
  `curvaAcumulada` con los reportes de avance agrupados por mes en vez de `schedule_entries`.

# Especificación Funcional: Dashboard Técnico-Financiero (v0.5.0 - Hito 5)

Este módulo provee la interfaz central de diagnóstico para el Director del Proyecto y otros colaboradores, integrando el avance físico de obra, los egresos y la rentabilidad del contrato.

---

## 1. Indicadores Financieros Principales (KPIs)

El dashboard consolida y calcula en tiempo real los siguientes KPIs financieros con precisión decimal (`decimal.js`):

1. **Valor Contractual:** Valor inicial pactado del contrato (`contracts.initial_value`).
2. **Valor Ejecutado Físico (VEF):** Suma total del valor de las cantidades ejecutadas reportadas en campo:
   $$\text{VEF} = \sum (\text{cantidad\_ejecutada}_i \times \text{unit\_value}_i)$$
3. **Costo Real Acumulado (CRA):** Sumatoria total de todos los egresos registrados (`cost_records.value`).
4. **Utilidad Bruta Estimada:**
   $$\text{Utilidad Bruta} = \text{VEF} - \text{CRA}$$
5. **Deducciones Estimadas:** Suma del IVA del AIU y la lista de deducciones variables configuradas:
   $$\text{Deducciones Estimadas} = \text{IVA sobre UAIU} + \sum \text{Deducción Variable}_d$$
6. **Utilidad Neta Estimada:**
   $$\text{Utilidad Neta} = \text{Utilidad Bruta} - \text{Deducciones Estimadas}$$
7. **Margen de Rentabilidad (%):**
   $$\text{Margen (\%)} = \frac{\text{Utilidad Neta}}{\text{VEF}} \times 100$$
   _(Si VEF es 0, el margen se reporta como 0% para evitar división por cero)._

---

## 2. Reglas del Semáforo de Rentabilidad y Alertas

El Margen de Rentabilidad define el estado de salud financiera del contrato usando la siguiente codificación visual:

- 🟢 **Verde (Saludable):** Margen de Rentabilidad $\ge 10\%$.
- 🟡 **Amarillo (Alerta):** $0\% \le \text{Margen de Rentabilidad} < 10\%$.
- 🔴 **Rojo (Pérdida):** Margen de Rentabilidad $< 0\%$.

---

## 3. Gráficos Interactivos (SVG Puro)

Para mantener la coherencia estética neón y el rendimiento veloz del sistema, el dashboard implementa dos gráficos vectoriales nativos (SVG):

### A. Gráfico de Comparación de Presupuesto (Barras)

- **Objetivo:** Comparar el Presupuesto Base (VTP) contratado frente a los Costos Reales Acumulados (CRA) y el Valor Ejecutado Físico (VEF).
- **Diseño:** Barras verticales adyacentes con colores neón diferenciados (Gris neutral para VTP, Rojo/Naranja para CRA, Verde/Celeste para VEF).

### B. Distribución de Egresos por Categorías (Pastel/Donut)

- **Objetivo:** Visualizar el porcentaje del presupuesto consumido en cada categoría de gasto (`materiales`, `mano_obra`, `equipos`, `transporte`, `seguridad_social`, `administrativos`, `otros`).
- **Diseño:** Gráfico de tipo Donut (pastel con centro hueco), donde cada sector tiene un color vibrante de la paleta y al pasar el mouse por encima muestra el valor exacto y el porcentaje en un tooltip central o flotante.

---

## 4. Criterios de Aceptación (BDD)

### Historia 1: Carga de KPIs Financieros

- **Dado** que un miembro del contrato ingresa a la pestaña del Dashboard,
- **Cuando** la base de datos tiene cargados ítems de presupuesto, reportes de avance físico, egresos y configuración de impuestos,
- **Entonces** el sistema muestra con exactitud decimal todos los KPIs financieros descritos.

### Historia 2: Comportamiento ante Datos Incompletos (Estado Vacío)

- **Dado** que un contrato es nuevo y no tiene ningún ítem de presupuesto o costo registrado,
- **Cuando** se visualiza el dashboard,
- **Entonces** el sistema muestra el estado vacío sin arrojar errores de división por cero y reporta 0% de avance físico y 0% de margen de rentabilidad.

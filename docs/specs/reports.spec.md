# Especificación Funcional: Reportes y Exportación (v0.7.0 - Hito 7)

Este módulo permite a cualquier miembro del contrato generar un reporte PDF con el estado técnico-financiero completo del contrato (KPIs, presupuesto, avance físico, costos y cortes de subcontratistas), para compartirlo con terceros (cliente, interventoría, entidad contratante) sin necesidad de acceso a la aplicación.

---

## 1. Información General

- **Funcionalidad:** Reportes / Exportación PDF.
- **Responsable Técnico:** Equipo de desarrollo EjecutaTrack.
- **Fecha de Creación:** 2026-07-04.
- **Versión Objetivo:** v0.7.0.

---

## 2. Contexto y Objetivos

- **Descripción:** El director de obra necesita compartir el estado consolidado del contrato (avance, costos, rentabilidad) con personas que no tienen acceso al sistema. El reporte reutiliza exactamente los mismos datos y fórmulas del Dashboard Técnico-Financiero (Hito 5), presentados en un documento PDF descargable, precedido de una vista previa en pantalla.
- **Historias de Usuario (BDD):**
  - **Dado** que un miembro del contrato (cualquier rol) ingresa a la pestaña "Reportes",
  - **Cuando** la página termina de cargar los datos del contrato,
  - **Entonces** el sistema muestra una vista previa con los KPIs principales y las tablas de presupuesto, avance, costos y cortes, y habilita el botón "Descargar PDF".
  - **Dado** que el usuario hace clic en "Descargar PDF",
  - **Cuando** el documento se genera en el navegador,
  - **Entonces** se descarga un archivo PDF con el mismo contenido de la vista previa, con precisión decimal idéntica a la del Dashboard.

---

## 3. Especificaciones de Interfaz y Comportamiento (UI/UX)

- **Ruta de Acceso:** `/contratos/[id]/reportes`, accesible desde el sidebar del contrato en el App Shell (entrada "Reportes", antes deshabilitada).
- **Elementos Clave de la Pantalla:**
  - `PageIntro` con título "Reportes" y descripción breve.
  - Fila de `Kpi`: Valor Contractual (VTP), Valor Ejecutado Físico (VEF), Costo Real Acumulado (CRA), Utilidad Neta Estimada, Margen de Rentabilidad (%).
  - `SectionCard` con tabla de presupuesto agrupada por capítulos (código, descripción, unidad, cantidad, valor unitario, total, peso %).
  - `SectionCard` con tabla de avance físico por ítem (cantidad ejecutada acumulada, % de avance).
  - `SectionCard` con tabla de costos por categoría (total por cada una de las 7 categorías).
  - `SectionCard` con tabla de cortes de subcontratistas (subcontratista, ítem, cantidad, valor, estado, seguridad social verificada).
  - `SectionCard` con el detalle de impuestos/deducciones (UAIU, IVA sobre UAIU, deducciones variables).
  - Botón "Descargar PDF" (icono `Download`), visible para **todos los roles** con membresía en el contrato — es una operación de solo lectura.
- **Estados de la Interfaz:**
  - **Carga:** skeleton (`animate-pulse`), mismo patrón que Dashboard/Subcontratistas.
  - **Vacío:** si el contrato no tiene ítems, costos ni reportes de avance, se muestra igualmente la vista previa con los KPIs en 0% (sin división por cero) y un `Callout` informativo ("Este contrato aún no tiene datos de presupuesto, avance o costos registrados").
  - **Éxito:** el botón muestra brevemente "Generando…" mientras se construye el PDF y dispara la descarga del navegador al terminar.
  - **Error:** si falla la carga de datos, `Callout` de tono `danger` con el mensaje de error y opción de reintentar.
- **Comportamiento Responsive:** las tablas usan `overflow-x-auto` (igual que el resto de la app) en pantallas angostas; el documento PDF tiene su propio layout de tamaño carta, independiente del viewport.

---

## 4. Diseño Técnico y Base de Datos

- **Tablas Involucradas (solo lectura):** `contracts`, `contract_items`, `cost_records`, `tax_settings`, `contract_deductions`, `progress_reports`, `subcontractors`, `payment_cuts`.
- **Modelo de Datos Utilizado:** reutiliza los tipos existentes de `src/types/schema.ts`. Nuevo tipo agregador `ReportData` en `src/services/reports.ts` que agrupa los resultados de los servicios existentes (`getContractById`, `getItems`, `getCostRecords`, `getTaxSettings`, `getContractDeductions`, `getProgressReports`, `getSubcontractors`, `getPaymentCuts`) más `generatedAt` (ISO string).
- **Cálculos:** reutiliza `computeContractMetrics()` (extraída de `src/app/(dashboard)/contratos/[id]/dashboard/page.tsx` hacia `src/lib/reportMetrics.ts`), que a su vez delega en las fórmulas puras de `src/lib/finance.ts` (`calcularKPIsBase`, `calcularUAIU`, `calcularIVA`, `calcularDeducciones`, `calcularUtilidadNeta`). No se reimplementa ninguna fórmula financiera.
- **Generación de PDF:** `@react-pdf/renderer`, 100% en el navegador (sin API route ni persistencia del archivo en Supabase Storage). El componente `src/components/reports/ReportDocument.tsx` recibe `ReportData` + las métricas ya calculadas como props.
- **Políticas RLS Aplicadas:** ninguna nueva — el reporte solo lee vía los mismos servicios ya protegidos por RLS de membresía (`is_contract_member`). Cualquier miembro del contrato puede leer y por lo tanto exportar.

---

## 5. Criterios de Aceptación Funcionales

- [x] Todos los roles con membresía en el contrato (director, residente, interventor, contratista) ven la vista previa y pueden descargar el PDF.
- [x] Los montos y porcentajes del PDF coinciden exactamente (misma precisión `decimal.js`) con los mostrados en el Dashboard Técnico-Financiero para el mismo contrato.
- [x] El PDF incluye el nombre/código/cliente del contrato y la fecha de generación en el encabezado.
- [x] Un contrato sin ítems, costos ni avances genera un reporte válido con 0% en los indicadores de avance y rentabilidad, sin errores de división por cero.
- [x] El botón "Descargar PDF" queda deshabilitado mientras se genera el documento, para evitar doble descarga.

**Evidencia de cierre (2026-07-04):** QA funcional en vivo sobre el contrato `ADECUACIONES ALCALDIA DE CURUMANI` confirmó carga de la vista previa, coincidencia con Dashboard (`VTP $45.000.000`, `VEF $3.000.000`, `CRA $1.000.000`, utilidad neta `$1.977.200`, margen `65.91%`), navegación desde el App Shell, responsive desktop/móvil sin overflow global, descarga manual del PDF y apertura correcta del archivo. Se corrigió además el proxy para que las fuentes públicas del PDF (`.woff`, `.woff2`, `.ttf`, `.otf`) no redirijan a `/login`.

---

## 6. Plan de Pruebas y Casos de Prueba

### Pruebas Unitarias / Integración

- **Función:** `getReportData(contractId, client)`
  - **Entrada:** cliente Supabase simulado con datos de contrato, ítems, costos, impuestos, deducciones, avances, subcontratistas y cortes.
  - **Salida esperada:** objeto `ReportData` con cada colección correctamente poblada y `generatedAt` como ISO string válido.
  - **Caso límite:** `getContractById` retorna `null` → `getReportData` lanza `Error('El contrato solicitado no existe.')`.
- **Función:** `computeContractMetrics(...)` (en `src/lib/reportMetrics.ts`)
  - **Entrada:** ítems, reportes de avance, costos, impuestos y deducciones de ejemplo (mismo fixture usado por `dashboard.test.ts`).
  - **Salida esperada:** mismos valores de VTP/VEF/CRA/UAIU/IVA/Utilidad Neta/Margen que produce hoy el Dashboard.
  - **Caso límite:** contrato vacío (sin ítems/costos/avances) → 0% de margen y avance, sin división por cero.

### Pruebas de Integración y E2E

- **Flujo:** Generación del reporte PDF de un contrato con datos reales.
  - **Pasos:** navegar a `/contratos/[id]/reportes`, verificar que la vista previa muestra los KPIs y tablas esperadas, hacer clic en "Descargar PDF" y confirmar que la descarga se dispara sin errores de consola.

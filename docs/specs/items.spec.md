# Especificación Funcional: Presupuesto e Ítems de Obra (v0.2.0)

Este documento define la especificación para el módulo de gestión del presupuesto contractual (**Hito 2**). Permitirá registrar, estructurar, editar y auditar los capítulos e ítems del presupuesto pactados en el contrato.

---

## 1. Información General

- **Funcionalidad:** Gestión y visualización del presupuesto contractual (capítulos, ítems, cantidades, precios unitarios, totales y pesos porcentuales).
- **Issue Relacionado:** #14, #15, #16
- **Responsable Técnico:** Integrante 2 / Integrante 3
- **Versión Objetivo:** v0.2.0-alpha

---

## 2. Historias de Usuario (BDD)

### Historia 1: Visualizar Presupuesto del Contrato (Cálculo de Totales y Pesos)

- **Dado** que un usuario (miembro del contrato con cualquier rol: `director`, `residente`, `interventor`, `contratista`) ha iniciado sesión,
- **Cuando** navega a la sección de "Presupuesto" de un contrato específico,
- **Entonces** el sistema renderiza la tabla de presupuesto mostrando para cada ítem de obra:
  1. Código (`item_code`).
  2. Descripción (`description`).
  3. Unidad de medida (`unit`).
  4. Cantidad contratada (`quantity`).
  5. Valor unitario (`unit_price`).
  6. Valor total del ítem ($\text{VT}_i = \text{quantity} \times \text{unit\_price}$).
  7. Peso porcentual del ítem respecto al presupuesto total del contrato ($\text{Pp}_i = \text{VT}_i / \text{VTP} \times 100$).
  8. Sumatoria total de valores contractuales ($\text{VTP} = \sum \text{VT}_i$).

### Historia 2: Registrar / Editar Ítem de Obra (Directores y Residentes)

- **Dado** que un `director` o `residente` está en la pestaña "Presupuesto",
- **Cuando** hace clic en "+ Nuevo Ítem" o "Editar" sobre un ítem existente e ingresa los campos obligatorios: Código del ítem (`item_code`), Descripción, Unidad, Cantidad y Valor Unitario,
- **Entonces** el sistema:
  1. Valida que la cantidad y el valor unitario sean números positivos.
  2. Guarda o actualiza el registro en `contract_items`.
  3. Recalcula de forma automática el peso porcentual (`weight_pct`) de todos los ítems del contrato basándose en la sumatoria acumulada actualizada.
- **Dado** que un `interventor` o `contratista` visualiza el presupuesto,
- **Entonces** el sistema oculta los botones de añadir, editar o eliminar ítems de obra.

### Historia 3: Eliminar Ítem de Obra (Directores y Residentes)

- **Dado** que un `director` o `residente` está en la pestaña "Presupuesto",
- **When** hace clic en "Eliminar" sobre un ítem y confirma la acción en pantalla,
- **Entonces** el sistema elimina el ítem de `contract_items` y recalcula los pesos porcentuales de los ítems restantes para mantener la suma del 100% de peso con tolerancia de `±0.01%`.

### Historia 4: Carga Masiva de Ítems desde Excel (Hito 8)

- **Dado** que un `director` o `residente` está en la pestaña "Presupuesto" de un contrato,
- **Cuando** hace clic en "Descargar plantilla", el sistema genera y descarga un archivo `.xlsx` con
  las columnas exactas (`Capitulo, Codigo, Descripcion, Unidad, Cantidad, Valor Unitario`) y una fila
  de ejemplo.
- **Cuando** el usuario sube un archivo `.xlsx` completado usando el botón "Importar desde Excel", el
  sistema parsea el archivo en el navegador, valida cada fila con las mismas reglas del alta manual
  (texto no vacío en capítulo/código/descripción, unidad dentro del conjunto válido, `quantity > 0`,
  `unit_value > 0`) y muestra una vista previa tabular señalando qué filas son válidas y cuáles
  tienen error (y por qué).
- **Entonces** el usuario puede confirmar la importación de únicamente las filas válidas; las filas
  inválidas se omiten y se listan en un resumen post-importación ("N ítems importados, M omitidos
  por errores").
- **Y** todo el procesamiento (lectura del `.xlsx`, validación, escritura en Supabase) ocurre sin una
  API route intermedia, igual que el patrón de exportación de PDF del Hito 7 — generación/lectura
  100% en el navegador.
- **Dado** que un `interventor` o `contratista` visualiza el presupuesto,
- **Entonces** el sistema oculta los botones "Descargar plantilla" e "Importar desde Excel" (mismas
  reglas de permisos que el alta manual).

---

## 3. Especificaciones de Interfaz y Comportamiento (UI/UX)

- **Ruta de Next.js:** `/contratos/[id]/presupuesto` (Protegida)
- **Componentes Visuales:**
  - **Encabezado:** Nombre del contrato, código de contrato y resumen de totales (Valor Total del Presupuesto actual vs. Valor Inicial contractual).
  - **Tabla de Presupuesto:**
    - Grilla interactiva organizada por código de ítem.
    - Acciones inline de "Editar" y "Eliminar" (visibles y accionables solo para Directores/Residentes).
  - **Formulario Modal/Drawer (Crear/Editar):**
    - Campos claros con foco verde neón.
    - Validación automática de campos numéricos mayores a cero.

---

## 4. Diseño Técnico y Base de Datos

- **Relación de Tablas:**
  - `contract_items` tiene una relación 1-a-muchos con `contracts` (`contract_id`).
- **Cálculo de Pesos (`weight_pct`):**
  - $\text{VT}_i = \text{quantity}_i \times \text{unit\_price}_i$
  - $\text{VTP} = \sum \text{VT}_j$
  - $\text{weight\_pct}_i = \frac{\text{VT}_i}{\text{VTP}} \times 100$
- **Aislamiento RLS:**
  - Lectura: Permitido a cualquier miembro del contrato (`public.is_contract_member(contract_id)`).
  - Escritura (Insert/Update/Delete): Permitido únicamente a directores y residentes autorizados.
- **Carga masiva (Hito 8):**
  - Librería `xlsx` (SheetJS), cargada con `import()` dinámico para no inflar el bundle inicial de
    la página (mismo patrón que `@react-pdf/renderer` en el módulo de Reportes).
  - Función pura `validateImportRows(rows)` (`src/lib/importValidation.ts`) — mismas reglas que la
    Historia 2, reutilizable y testeable sin generar un archivo Excel real.
  - Servicio `createItems(contractId, items[], client)` (`src/services/items.ts`) — inserción en
    lote (`.insert(array)`), función nueva y separada de `createItem` para no alterar su firma ni
    sus pruebas existentes.

---

## 5. Criterios de Aceptación (Definición de Hecho)

1. **Precisión Financiera:** Los cálculos monetarios y de porcentajes coinciden al céntimo con las fórmulas definidas en `FINANCIAL_FORMULAS.md`.
2. **Validación de Roles:** Se verifica en el servidor y la base de datos que los interventores y contratistas no puedan alterar el presupuesto.
3. **Calidad de Código:** Pasa ESLint, Prettier y Vitest de forma exitosa.
4. **Importación parcial (Hito 8):** el sistema nunca inserta una fila inválida; la importación es
   parcial (se importan las filas válidas y se informan las omitidas), no todo-o-nada por archivo.

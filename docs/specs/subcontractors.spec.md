# Especificación Funcional: Control de Subcontratistas y Cortes de Cobro (Hito 6)

Este módulo gestiona la relación contractual con los subcontratistas y automatiza la fiscalización técnica e impositiva de sus cobros parciales.

---

## 1. Modelo de Datos y Relaciones

El módulo opera con dos tablas clave en Supabase:

### A. Subcontratistas (`subcontractors`)

Almacena la información de contacto y especialidad de los contratistas de obra parcial:

- `id` (uuid, clave primaria)
- `contract_id` (uuid, referencia al contrato)
- `name` (text, nombre completo o razón social)
- `document_id` (text, NIT o cédula de ciudadanía)
- `phone` (text, teléfono)
- `specialty` (text, especialidad de obra, ej. _Estructuras, Pintura_)

### B. Cortes de Cobro / Actas Parciales (`payment_cuts`)

Registra las solicitudes de pago del subcontratista asociadas a ítems del presupuesto:

- `id` (uuid, clave primaria)
- `subcontractor_id` (uuid, referencia al subcontratista)
- `item_id` (uuid, referencia al ítem de presupuesto de `contract_items`)
- `cut_date` (date, fecha del corte)
- `quantity_claimed` (numeric, cantidad de obra que cobra en esta acta)
- `value_to_pay` (numeric, valor neto a pagar)
- `social_security_verified` (boolean, planilla de aportes al día)
- `status` (text, estado de aprobación: `pendiente`, `aprobado`, `pagado`, `rechazado`)
- `observations` (text, comentarios de interventoría/residencia)

---

## 2. Historias de Usuario y Reglas de Negocio (BDD)

### Historia 1: Registrar un Subcontratista

- **Dado** que un `director` o `residente` de obra está en la pestaña "Subcontratistas",
- **Cuando** añade un registro ingresando nombre, documento, especialidad y teléfono,
- **Entonces** el sistema lo almacena en la tabla `subcontractors`.

### Historia 2: Flujo de Aprobación de Cortes de Cobro

- **Dado** que un `director` o `residente` está gestionando un corte de cobro de un subcontratista,
- **Cuando** intenta cambiar el estado a `'aprobado'` o `'pagado'`,
- **Entonces** el sistema valida que `social_security_verified` sea `true`.
- **Y** si se encuentra en `false`, la base de datos y la aplicación rechazan la transacción arrojando un error descriptivo (de acuerdo al constraint `cut_requires_social_security`).

### Historia 3: Alerta de Cantidades Excedidas

- **Dado** que un subcontratista presenta un corte cobrando una cantidad `quantity_claimed` para el ítem _i_,
- **Cuando** la sumatoria de todas sus cantidades cobradas (aprobadas/pagadas) más la actual supera la cantidad acumulada ejecutada real reportada para dicho ítem en el avance de obra de campo (`progress_reports`),
- **Entonces** el sistema despliega una advertencia visual prominente en la interfaz:
  > ⚠️ **Advertencia de sobre-cobro:** La cantidad acumulada cobrada para este ítem supera el avance real ejecutado reportado en campo.

---

## 3. Estados de la Interfaz de Usuario (UI)

La pantalla implementará los estados de carga y visualización del listado:

1. **Carga (Loading):** Skeletons para el listado de subcontratistas y cortes de pago.
2. **Vacío (Empty State):** Mensajes guiados e interactivos cuando no hay subcontratistas o cortes de cobro creados.
3. **Lectura para Colaboradores no Directivos:** Ocultar los botones de creación y controles de estado para roles de `interventor` y `contratista`.

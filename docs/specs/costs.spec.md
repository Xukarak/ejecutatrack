# Especificación Funcional: Registro de Costos Reales / Egresos Directos (Hito 4)

Este módulo permite llevar el control financiero de los egresos directos cargados en el contrato, posibilitando calcular el Costo Real Acumulado (CRA) y compararlo con el presupuesto.

---

## 1. Modelo de Datos y Atributos

La tabla asociada en Supabase es `cost_records`, con el siguiente esquema:

- `id`: uuid (clave primaria).
- `contract_id`: uuid (referencia al contrato).
- `item_id`: uuid (referencia opcional a un ítem de obra de `contract_items`).
- `date`: date (fecha del egreso, valor por defecto actual).
- `category`: text (con check constraint de categorías válidas).
- `concept`: text (concepto detallado del gasto).
- `value`: numeric (valor monetario mayor que 0).
- `provider`: text (nombre del proveedor o subcontratista).
- `support_url`: text (enlace opcional al documento de soporte de pago).
- `observations`: text (comentarios).

---

## 2. Historias de Usuario (BDD)

### Historia 1: Registrar un Costo Real

- **Dado** que un `director` o `residente` de obra está en la pestaña "Costos" de un contrato,
- **Cuando** hace clic en "+ Nuevo Costo" e ingresa la fecha, categoría, concepto, valor positivo, proveedor y opcionalmente asocia un ítem del presupuesto,
- **Entonces** el sistema guarda la entrada en Supabase tras verificar que:
  - El valor sea mayor que 0.
  - La categoría sea una de las permitidas.
  - El concepto no esté vacío.

### Historia 2: Visualizar y Filtrar Egresos

- **Dado** que cualquier miembro del contrato accede al panel de costos,
- **Cuando** carga la pantalla,
- **Entonces** visualiza:
  - La sumatoria total del Costo Real Acumulado (CRA).
  - Un listado histórico ordenado por fecha de forma descendente.
  - Filtros interactivos para filtrar el listado por categoría y rango de fechas.

### Historia 3: Permisos de Modificación

- **Dado** que un `interventor` o `contratista` ve el listado de egresos,
- **Entonces** no tiene acceso a los botones para crear, modificar o eliminar registros de costos, asegurando la auditoría de los datos.

---

## 3. Estados de la Interfaz de Usuario (UI)

Para garantizar una experiencia premium, la pantalla implementará los siguientes estados visuales explícitos:

1. **Estado de Carga (Loading):** Un esqueleto animado (skeleton screen) simulando la tabla y la tarjeta de sumatoria de costos.
2. **Estado Vacío (Empty State):** Una ilustración amigable y un mensaje claro para contratos que aún no registran egresos, guiando al director a crear el primero.
3. **Estado de Error:** Un banner con diseño sutil y un botón de reintento en caso de fallos de red o base de datos.
4. **Estado de Éxito:** Animaciones fluidas al guardar cambios, notificaciones temporales no intrusivas en verde neón confirmando la acción.

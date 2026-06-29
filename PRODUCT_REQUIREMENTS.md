# PRODUCT_REQUIREMENTS.md — EjecutaTrack MVP

Este documento define las especificaciones y requisitos funcionales detallados para el desarrollo del Producto Mínimo Viable (MVP) de **EjecutaTrack**. 

---

## 1. Objetivo del MVP
Construir una primera versión funcional (web responsiva) que permita crear un contrato de obra, estructurar su presupuesto por capítulos e ítems, reportar avance físico en campo, registrar egresos (costos reales), configurar deducciones tributarias y visualizar un dashboard de control de desviaciones y rentabilidad técnica-financiera.

---

## 2. Requisitos de Autenticación y Acceso
El sistema debe garantizar la seguridad de la información mediante un esquema de usuarios y roles básicos.

### Funcionalidades
* **Registro de usuario:** Creación de cuenta mediante correo electrónico y contraseña.
* **Inicio de sesión (Login):** Validación de credenciales.
* **Cierre de sesión (Logout):** Destrucción de sesión y redirección.
* **Seguridad de datos:** Los usuarios solo pueden ver y editar los contratos que hayan creado o a los que se les haya dado acceso explícito.

### Criterios de Aceptación
* El sistema debe validar que el formato de correo sea correcto.
* La contraseña debe cumplir un mínimo de 6 caracteres.
* El usuario no autenticado que intente acceder a rutas protegidas (ej. `/dashboard`, `/contratos`) debe ser redirigido automáticamente a `/login`.
* Las llamadas a la base de datos deben estar protegidas mediante políticas de seguridad por fila (Row Level Security - RLS) en Supabase para evitar accesos no autorizados.

---

## 3. Gestión de Contratos
Permite dar de alta y administrar los contratos de obra civil.

### Funcionalidades
* **Crear Contrato:** Formulario de registro.
* **Modificar Contrato:** Edición de metadatos del contrato.
* **Listado de Contratos:** Dashboard inicial que muestra la lista de contratos activos e inactivos del usuario.
* **Gestión de Colaboradores:** El director del contrato puede invitar a otros usuarios (por correo) y asignarles un rol (`residente`, `interventor`, `contratista`), así como revocar accesos. Esto materializa el acceso explícito descrito en §2 y habilita la operación multi-rol (residente reporta en campo, interventor valida).

### Campos Requeridos del Contrato
* Nombre del contrato.
* Número de contrato o identificador único.
* Cliente o Entidad Contratante.
* Valor Inicial del Contrato.
* Fecha de Inicio.
* Fecha de Terminación Estimada.
* Estado: *En planificación*, *En ejecución*, *Suspendido*, *Liquidado*.
* Ubicación / Obra.
* Observaciones.

### Criterios de Aceptación
* Un contrato no puede crearse con un valor inicial negativo o en blanco.
* La fecha de terminación debe ser igual o posterior a la fecha de inicio.
* El listado inicial debe cargarse en menos de 2 segundos.
* Al eliminar un contrato, se deben eliminar en cascada (o restringir según reglas) sus ítems y registros asociados.

---

## 4. Presupuesto e Ítems de Obra
Permite ingresar el desglose presupuestal del contrato.

### Funcionalidades
* **Crear Ítem de Obra:** Ingreso manual de código, descripción, unidad, cantidad y valor unitario.
* **Agrupación por Capítulos:** Organización lógica de los ítems en capítulos (ej. *Capítulo 1: Cimentación*, *Capítulo 2: Estructura*).
* **Cálculo Automático:** Determinación de costos totales y el peso porcentual de cada actividad.

### Fórmulas del Presupuesto
* $\text{Valor Total del Ítem} = \text{Cantidad Contratada} \times \text{Valor Unitario}$
* $\text{Valor Total del Presupuesto} = \sum (\text{Valores Totales de todos los Ítems})$
* $\text{Peso Porcentual del Ítem} = \frac{\text{Valor Total del Ítem}}{\text{Valor Total del Presupuesto}} \times 100\%$

### Criterios de Aceptación
* El peso porcentual total de la suma de los ítems de un contrato debe equivaler al 100% (tolerancia de redondeo del 0.01%).
* No se puede eliminar un ítem de obra si ya posee registros de avance físico o costos reales vinculados.
* El usuario puede editar la descripción, cantidad y valor unitario del ítem de obra si el contrato está *En planificación*. Si está *En ejecución*, la edición requiere confirmación o alertas de control.

---

## 5. Programación y Avance Físico
Permite definir la **programación planeada** del contrato y luego documentar el **avance real** de ejecución de cada ítem de obra directamente desde el campo de trabajo. El cruce de ambos es la propuesta de valor central del producto.

### Funcionalidades
* **Registrar Programación (Planeado):** Distribuir la cantidad contratada de cada ítem en periodos (cantidad que se planea ejecutar entre dos fechas). Esto define la curva planeada contra la cual se mide el avance real.
* **Registrar Avance (Real):** Reportar cantidades físicas ejecutadas asociadas a una fecha y responsable.
* **Cálculo de Progreso:** Acumulado de cantidades ejecutadas, porcentaje de avance por ítem y avance global del contrato.
* **Cálculo de Programado a la Fecha:** Acumulado de cantidades programadas con periodo finalizado a la fecha actual, ponderado por el peso porcentual del ítem, para comparar planeado vs. real.

### Fórmulas de Avance
* $\text{Cantidad Acumulada Ejecutada} = \sum (\text{Cantidades Ejecutadas en los reportes del ítem})$
* $\text{Avance de la Actividad (\%)} = \frac{\text{Cantidad Acumulada Ejecutada}}{\text{Cantidad Contratada}} \times 100\%$
* $\text{Valor Ejecutado de la Actividad} = \text{Cantidad Acumulada Ejecutada} \times \text{Valor Unitario Contratado}$
* $\text{Avance Físico General del Contrato (\%)} = \sum (\text{Avance de la Actividad (\%)} \times \text{Peso Porcentual del Ítem})$

### Criterios de Aceptación
* Si el avance reportado hace que la cantidad acumulada supere la cantidad contratada, el sistema debe permitir grabarlo pero emitirá una alerta visual indicando "Mayor Cantidad Ejecutada" (sobrecosto físico).
* Las fechas de los reportes de avance no pueden ser anteriores a la fecha de inicio del contrato.
* La suma de cantidades programadas de un ítem no debería superar su cantidad contratada; si lo hace, el sistema permite grabarlo pero emite una alerta visual de "Programación Excedida".
* Los periodos de programación deben estar dentro del rango de fechas del contrato (inicio y terminación).

---

## 6. Costos Reales
Permite consolidar y clasificar todos los egresos del proyecto para compararlos contra el valor presupuestado.

### Funcionalidades
* **Registrar Gasto/Costo:** Egresos asociados al contrato.
* **Clasificación por Categoría:** Clasificar los costos en *Materiales*, *Mano de Obra*, *Equipos*, *Transporte*, *Seguridad Social*, *Gastos Administrativos*, u *Otros*.
* **Asociación de Ítem (Opcional):** Permite asociar un costo directamente a un ítem de obra para medir el margen unitario.

### Campos de Costos
* Contrato asociado (obligatorio).
* Fecha del egreso (obligatorio).
* Tipo/Categoría de costo (obligatorio).
* Concepto/Descripción (obligatorio).
* Valor del egreso (obligatorio).
* Proveedor, Subcontratista o Responsable.
* Ítem de obra relacionado (opcional).
* Observaciones.

### Criterios de Aceptación
* El costo registrado debe ser un número positivo mayor a cero.
* El dashboard financiero debe sumar automáticamente todos los egresos y listarlos por categorías.

---

## 7. Configuración de Deducciones e Impuestos
Permite configurar el impacto fiscal y de descuentos administrativos sobre la facturación del contrato. Las fórmulas detalladas y ejemplos numéricos están en [`docs/specs/FINANCIAL_FORMULAS.md`](docs/specs/FINANCIAL_FORMULAS.md).

### Configuración Estructural por Contrato (`tax_settings`)
* **AIU (\%):** El usuario ingresa de forma independiente los porcentajes de **Administración**, **Imprevistos** y **Utilidad**. Definen la estructura del margen del contrato.
* **IVA (\%):** Por defecto **19%** (editable). Se calcula **sobre la Utilidad del AIU**, no sobre el valor total del contrato.

### Deducciones Variables — Lista Configurable (`contract_deductions`)
* El usuario administra una **lista** de descuentos, agregando cada uno con su **nombre** y su **porcentaje** (ej. Retención en la fuente, Retención de ICA, Estampilla Pro-Cultura, Pro-Desarrollo, Pro-Deporte, etc.).
* Cada deducción puede agregarse, editarse y eliminarse libremente.
* El sistema puede pre-sugerir las deducciones más comunes en 0% para que el usuario solo ajuste el valor.

### Criterios de Aceptación
* Los porcentajes (AIU, IVA y cada deducción de la lista) pueden editarse de forma independiente por cada contrato.
* El IVA se calcula exclusivamente sobre el valor de la Utilidad del AIU.
* La lista de deducciones admite cero, una o varias entradas; cada porcentaje debe ser mayor o igual a cero.
* El sistema debe utilizar estos valores para estimar la utilidad neta del contratista (ver Dashboard §8).

---

## 8. Dashboard Técnico-Financiero
Panel visual consolidado para la toma de decisiones del director de obra.

### KPIs a Mostrar
* **Valor Contractual:** Presupuesto total contratado.
* **Valor Ejecutado Físico:** Valorización del avance físico actual ($\sum \text{Valor Ejecutado de Actividades}$).
* **Porcentaje de Avance Físico General.**
* **Avance Programado a la Fecha (\%) y su Valor:** Cuánto se debería haber ejecutado según la programación (ver §5), base de la comparación planeado vs. real.
* **Desviación de Cronograma:** $\text{Avance Físico General} - \text{Avance Programado a la Fecha}$. Indicador de adelanto (positivo) o atraso (negativo) frente al plan.
* **Costo Real Acumulado:** Sumatoria total de egresos registrados.
* **Utilidad Bruta Estimada:** $\text{Valor Ejecutado Físico} - \text{Costo Real Acumulado}$.
* **Deducciones Estimadas:** Suma de todas las deducciones de la lista (§7) aplicadas sobre su base correspondiente, más el IVA calculado sobre la Utilidad del AIU. Detalle de fórmulas en [`docs/specs/FINANCIAL_FORMULAS.md`](docs/specs/FINANCIAL_FORMULAS.md).
* **Utilidad Neta Estimada:** $\text{Utilidad Bruta Estimada} - \text{Deducciones Estimadas}$.
* **Margen de Rentabilidad (\%):** $\frac{\text{Utilidad Neta Estimada}}{\text{Valor Ejecutado Físico}} \times 100\%$.

### Criterios de Aceptación
* Los KPIs e indicadores deben actualizarse en tiempo real al registrar un nuevo avance o costo.
* El dashboard debe contar con un indicador visual de salud financiera (ej. color verde para rentabilidad positiva, amarillo para utilidades bajas, y rojo para pérdidas).

---

## 9. Cortes y Subcontratistas
Control de las actas de pago a contratistas parciales o mano de obra subcontratada.

### Funcionalidades
* **Registrar Subcontratistas:** Ficha con nombre/razón social, NIT/Cédula, contacto y especialidad.
* **Crear Corte de Pago:** Registro de una pre-factura o cobro parcial de obra, especificando el subcontratista, el ítem asociado, la cantidad de obra que cobra y la fecha.
* **Verificación de Seguridad Social:** Checkbox manual que certifica que el subcontratista presentó la planilla de aportes al día antes de autorizar el pago.
* **Estado del Corte:** *Pendiente*, *Aprobado*, *Pagado*, o *Rechazado*.

### Criterios de Aceptación
* El sistema debe emitir una advertencia si la cantidad cobrada por el subcontratista en un ítem supera el avance físico acumulado registrado para ese mismo ítem de obra.
* Un corte no puede marcarse como *Aprobado* o *Pagado* si no está marcado como verificado el campo de "Seguridad Social al día".

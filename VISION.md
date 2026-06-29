# VISION.md — EjecutaTrack

## 1. Nombre del Producto
**EjecutaTrack**

## 2. Descripción General
EjecutaTrack es una aplicación orientada al control técnico, financiero y administrativo de contratos de obra civil, infraestructura y vías. Su propósito es sincronizar la programación inicial de un contrato con el avance real ejecutado en campo, permitiendo visualizar la rentabilidad del proyecto, los costos reales, los pagos a subcontratistas, el cumplimiento de seguridad social y el impacto de impuestos, retenciones y estampillas de manera integral.

La aplicación busca consolidar y centralizar la información para que directores administrativos, directores de ejecución, ingenieros residentes, interventores y contratistas no trabajen con información dispersa, planillas desconectadas ni cálculos manuales propensos a errores.

## 3. Problema que Resuelve
En la ejecución de proyectos de infraestructura y construcción, la programación técnica y el estado financiero real de la obra suelen estar desvinculados. Esto genera:
* **Desconocimiento del avance físico real** en relación a lo inicialmente programado en el cronograma.
* **Cálculo manual de rentabilidad**, lo que incrementa el riesgo de retrasos en la detección de pérdidas.
* **Errores y omisiones en la aplicación de impuestos y deducciones** específicas de contratos estatales o privados (IVA, retenciones, estampillas pro-cultura, pro-desarrollo, etc.).
* **Falta de control sobre subcontratistas y mano de obra**: Dificultad para auditar si los cobros presentados por maestros u otros subcontratistas corresponden estrictamente a las cantidades realmente ejecutadas y aprobadas en campo.
* **Riesgo en seguridad social**: Falta de un control ágil y centralizado de los pagos de aportes de la seguridad social de los trabajadores y subcontratistas en obra, exponiendo al contratista principal a sanciones y responsabilidades solidarias.
* **Toma de decisiones reactivas**: Falta de visibilidad oportuna de desviaciones de costos o cantidades de obra, impidiendo acciones correctivas a tiempo.

## 4. Usuarios Objetivo
* **Directores Administrativos / Financieros:** Necesitan controlar la caja, impuestos, utilidades y pagos autorizados.
* **Directores de Ejecución / Gerentes de Proyectos:** Requieren visibilidad del avance general del contrato y desviaciones del presupuesto.
* **Ingenieros Residentes:** Encargados de ingresar el avance diario/semanal en campo y las cantidades físicas ejecutadas.
* **Interventores:** Supervisan y validan que el avance reportado sea real y se ajuste a las especificaciones técnicas del contrato.
* **Contratistas Independientes:** Desean controlar sus costos, mano de obra, rendimientos y rentabilidad neta de la obra.

## 5. Propuesta de Valor
EjecutaTrack permite conocer en tiempo real el estado técnico y financiero de una obra, cruzando programación, avance físico, costos reales, impuestos, pagos y obligaciones de seguridad social.

Su valor principal es ayudar a responder de forma confiable preguntas como:
* ¿Cuánto se ha ejecutado físicamente en obra y cuánto representa en dinero?
* ¿Cuánto estaba programado ejecutar a la fecha actual?
* ¿Cuánto dinero se ha gastado realmente contra el presupuesto programado?
* ¿Qué pagos a subcontratistas están pendientes y si corresponden al avance real verificado?
* ¿Qué subcontratistas o trabajadores tienen al día el soporte de pago de su seguridad social?
* ¿Cuál es la rentabilidad neta actual de la obra restando costos directos, indirectos, impuestos y deducciones?

## 6. Flujo Principal del Usuario
1. **Creación del Contrato:** El usuario crea la ficha del contrato con sus datos básicos (fechas, valor total, entidad contratante).
2. **Carga de Presupuesto:** Se cargan los ítems, capítulos de obra, cantidades contratadas y valores unitarios.
3. **Configuración de Deducciones:** Se configuran los porcentajes aplicables de IVA, retenciones, estampillas y AIU específicos del contrato.
4. **Registro de la Programación:** Se define la programación inicial del proyecto (cronograma).
5. **Reporte de Avance Diario/Semanal:** El ingeniero residente reporta las cantidades físicas ejecutadas por cada ítem de obra.
6. **Cálculo de Avance Físico:** El sistema consolida los reportes de avance y calcula el porcentaje físico total del contrato.
7. **Registro de Costos Reales:** El área administrativa registra egresos por materiales, personal, alquiler de equipos, transporte, etc.
8. **Gestión de Cortes y Subcontratistas:** Se cargan los cortes de obra de subcontratistas, validando que tengan el soporte de seguridad social al día y que no excedan el avance registrado.
9. **Visualización y Diagnóstico:** A través del dashboard técnico-financiero, el usuario analiza las desviaciones, costos acumulados y rentabilidad neta.

## 7. MVP (Producto Mínimo Viable)
El MVP de EjecutaTrack se limitará a proveer las herramientas core del control de obras en web:
* **Módulo de Contratos y Presupuestos:** Registro manual de contratos e ítems de presupuesto con cálculos de peso porcentual automático.
* **Módulo de Avance Físico:** Reporte de cantidades ejecutadas por ítem de obra y cálculo automático del avance del contrato.
* **Módulo de Costos Reales:** Registro y clasificación de egresos del proyecto.
* **Dashboard Financiero Inicial:** Cruce de información para visualizar presupuesto vs. costos reales, avance físico general y utilidad estimada.

## 8. Funcionalidades Excluidas del MVP
* Cálculo automático de cantidades de obra estructural o pavimentos (cómputos métricos desde software CAD/BIM).
* Interpretación automática de planos mediante Inteligencia Artificial.
* Integraciones bidireccionales automáticas con el portal transaccional SECOP u otros sistemas de contratación estatal.
* Pasarelas de pago o transferencias bancarias directas desde la aplicación.
* Control detallado y gestión física de inventarios de almacén/bodega.
* Aplicación móvil nativa en tiendas de apps (el MVP será web responsive).

## 9. Criterio de Éxito del MVP
El MVP se considerará exitoso si un usuario administrador o contratista es capaz de crear un contrato desde cero, configurar sus ítems de presupuesto, ingresar reportes semanales de avance y costos reales de insumos, y visualizar en una sola pantalla si el proyecto se encuentra en zona de utilidad o pérdida con datos financieros correctos.

## 10. Principio Rector
*EjecutaTrack no reemplaza el criterio técnico del ingeniero ni calcula cantidades de obra de manera automática. Organiza, cruza y analiza la información ingresada por el equipo técnico y administrativo para garantizar el control, la transparencia y la rentabilidad del contrato.*

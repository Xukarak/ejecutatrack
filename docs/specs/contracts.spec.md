# SPEC-02: Gestión de Contratos e Impuestos

Este documento define la especificación de comportamiento y diseño técnico para el módulo de Gestión de Contratos, membresías y deducciones tributarias de **EjecutaTrack** (Hito 1 - v0.1.0).

---

## 1. Información General

- **Funcionalidad:** Creación, edición, listado de contratos, membresía multi-rol y configuración de AIU, IVA y lista de deducciones dinámicas.
- **Issue Relacionado:** #10, #11, #12
- **Responsable Técnico:** Integrante 2 / Integrante 3
- **Versión Objetivo:** v0.1.0-alpha

---

## 2. Historias de Usuario (BDD)

### Historia 1: Crear Contrato y Asignar Director

- **Dado** que un director administrativo ha iniciado sesión en la app,
- **Cuando** va al formulario de "+ Nuevo Contrato" e ingresa el Nombre, Número, Cliente, Valor Inicial, Fecha de Inicio y Fecha de Fin,
- **Entonces** el sistema:
  1. Registra el contrato en la base de datos.
  2. Registra al creador como miembro del contrato con el rol de `director` en `contract_members`.
  3. Crea una fila vacía en `tax_settings` para inicializar el AIU e IVA por defecto.

### Historia 2: Ver Dashboard de Contratos (Listado por Membresía)

- **Dado** que un ingeniero residente o un interventor ha iniciado sesión,
- **Cuando** accede a la lista de contratos,
- **Entonces** el sistema renderiza únicamente las tarjetas de los contratos a los que pertenece en `contract_members` (donde fue invitado), mostrando el Nombre, Cliente, Valor de Contrato, Estado y Porcentaje de Avance General.

### Historia 3: Configurar AIU y Deducciones de Lista

- **Dado** que un director ingresa a la configuración financiera de un contrato,
- **Cuando** parametriza los porcentajes de AIU (Administración, Imprevistos, Utilidad), IVA, y agrega deducciones personalizadas a la lista (ej. _Retención de Renta 2.5%_, _Estampilla Pro-Cultura 1%_),
- **Entonces** el sistema:
  - Guarda los porcentajes estructurales en `tax_settings`.
  - Inserta, actualiza o elimina registros en la tabla dinámica `contract_deductions` asociados a dicho contrato.

---

## 3. Especificaciones de Interfaz y Comportamiento (UI/UX)

- **Rutas de Next.js:**
  - Lista de Contratos: `/contratos` (Protegida)
  - Crear Contrato: `/contratos/nuevo` (Protegida)
  - Impuestos y Deducciones: `/contratos/[id]/configuracion` (Protegida)

### Configuración Financiera (Look & Feel)

El panel de impuestos y deducciones se diseña bajo la estética premium oscura:

- **Sección AIU e IVA:** Formulario simple con campos numéricos para `Administración (%)`, `Imprevistos (%)`, `Utilidad (%)` y `IVA (%)` (por defecto 19.00% sobre la base de la utilidad).
- **Sección Deducciones Variables:**
  - Tabla dinámica donde el usuario visualiza deducciones vigentes.
  - Botón de `+ Agregar Deducción` que añade una fila inline.
  - Cada fila tiene: Nombre, Porcentaje, Selector de Base (`Valor Ejecutado` o `Utilidad AIU`) y un botón de eliminar.

---

## 4. Diseño Técnico y Base de Datos

- **Relaciones y Almacenamiento:**
  - Un contrato se vincula a perfiles de usuarios mediante `contract_members` para control de accesos.
  - La tabla `tax_settings` posee una relación 1-a-1 con `contracts`.
  - La tabla `contract_deductions` posee una relación 1-a-muchos con `contracts`.
- **Fórmulas de Cálculo Tributario (Basado en `FINANCIAL_FORMULAS.md`):**
  - $\text{Utilidad del AIU (UAIU)} = \frac{\text{aiu\_utilidad\_pct}}{100} \times \text{VEF}$
  - $\text{IVA} = \frac{\text{iva\_pct}}{100} \times \text{UAIU}$
  - Para cada deducción $d$ en la lista:
    - $\text{Monto}_d = \frac{\text{percentage}}{100} \times \text{Base}_d$ (donde $\text{Base}_d$ es $\text{VEF}$ o $\text{UAIU}$ según el selector).
- **Aislamiento RLS:** Validado mediante la función `public.is_contract_member(contract_id)` para asegurar el aislamiento absoluto de datos entre clientes.

---

## 5. Criterios de Aceptación Funcionales

- [ ] Un usuario con rol diferente de `director` en un contrato no puede modificar las deducciones ni el AIU de dicho contrato.
- [ ] La suma de porcentajes de AIU no puede ser negativa.
- [ ] Las deducciones variables deben validar que el porcentaje esté entre `0` y `100`.
- [ ] Al listar contratos, se comprueba que el usuario autenticado forme parte de `contract_members` para cada contrato devuelto.

---

## 6. Plan de Pruebas (Casos de Prueba)

### Pruebas Unitarias (Cálculos de Deducciones de Lista)

- **Caso: Suma de Deducciones de Lista**
  - Entrada: `VEF = 7,600,000`, `UAIU = 380,000`, `deducciones = [{ name: 'Retencion', percentage: 2.5, base: 'valor_ejecutado' }, { name: 'Estampilla', percentage: 1.0, base: 'utilidad' }]`
  - Cálculos:
    - Retención: $2.5\% \times 7,600,000 = 190,000$
    - Estampilla: $1.0\% \times 380,000 = 3,800$
  - Salida esperada: Total deducciones $= 193,800$.

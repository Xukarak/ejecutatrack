# DESIGN_SYSTEM.md — Sistema de Diseño de EjecutaTrack

Este documento define las directrices visuales, paleta de colores, tipografías y componentes reutilizables de **EjecutaTrack** basados en la propuesta UX/UI aprobada para el MVP. Esto servirá como guía para el **Integrante 2** al configurar Tailwind CSS y codificar los componentes UI.

---

## 1. Concepto Visual (Look & Feel)

El sistema utiliza un enfoque **Premium Dark Mode** con acentos **Verde Neón (Lima)**. Esta combinación ofrece:

- **Foco en la información crítica:** Alta legibilidad en indicadores clave (estados, porcentajes y valores monetarios).
- **Menor fatiga visual:** Ideal para directores y residentes de obra que revisan pantallas frecuentemente.
- **Estética moderna y profesional:** Estilo técnico y sofisticado orientado a la ingeniería.

---

## 2. Paleta de Colores (Tailwind CSS Config)

Para la implementación con Tailwind CSS, se recomienda extender el archivo `tailwind.config.js` con los siguientes tokens de color:

```javascript
module.exports = {
  theme: {
    extend: {
      colors: {
        background: '#0c0d0e', // Fondo principal ultra-oscuro
        surface: {
          DEFAULT: '#18191b', // Fondo de tarjetas y paneles
          hover: '#222326', // Estado hover de tarjetas
        },
        primary: {
          DEFAULT: '#d4ff70', // Verde Neón / Lima para acentos principales
          hover: '#c2f05a',
          foreground: '#0c0d0e', // Texto oscuro sobre fondo primario
        },
        status: {
          ejecucion: {
            bg: 'rgba(212, 255, 112, 0.1)',
            text: '#d4ff70',
          },
          planificacion: {
            bg: '#2e3033',
            text: '#a3a8b0',
          },
          suspendido: {
            bg: 'rgba(239, 68, 68, 0.1)',
            text: '#ef4444',
          },
          liquidado: {
            bg: 'rgba(59, 130, 246, 0.1)',
            text: '#3b82f6',
          },
        },
      },
    },
  },
};
```

---

## 3. Tipografía

- **Fuente Principal:** `Inter` o `Outfit` (vía Google Fonts) por su excelente legibilidad en números y tablas.
- **Jerarquía de Textos:**
  - **Títulos de Pantalla (H1):** `font-semibold text-2xl md:text-3xl text-white`
  - **Títulos de Tarjetas / Secciones (H2):** `font-medium text-lg text-white`
  - **Textos Secundarios / Meta-datos:** `text-sm text-neutral-400`
  - **Valores Financieros / KPIs:** `font-bold text-xl md:text-2xl text-white tracking-tight`

---

## 4. Inventario de Componentes y Clases Recomendadas

### A. Botones (Buttons)

1. **Botón Primario (ej. "Guardar Contrato", "+ Nuevo Contrato"):**
   - **Clases:** `bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-all duration-200`
2. **Botón Secundario / Cancelar:**
   - **Clases:** `bg-neutral-800 text-neutral-200 hover:bg-neutral-700 font-medium px-4 py-2 rounded-lg transition-all duration-200`

### B. Tarjeta de Contrato (Contract Card)

- **Estructura:**
  - Contenedor con fondo `surface` y borde sutil.
  - Cabecera con Nombre y Badge de Estado.
  - Cuerpo con Valor y barra de progreso.
- **Clases del contenedor:** `bg-surface border border-neutral-800 hover:border-neutral-700 rounded-xl p-6 transition-all duration-200 flex flex-col gap-4`

### C. Campos de Entrada (Form Inputs)

- **Clases:** `bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white placeholder-neutral-500 rounded-lg px-4 py-2.5 outline-none w-full transition-all duration-200`

### D. Barra de Progreso (Progress Bar)

- **Clases:**
  - Fondo: `h-2 w-full bg-neutral-800 rounded-full overflow-hidden`
  - Relleno: `h-full rounded-full transition-all duration-300` (El color depende del avance físico o el estado).

---

## 5. Análisis y Sugerencias de Mejora (Feedback de QA/Tech Lead)

Tras auditar la propuesta visual, proponemos las siguientes optimizaciones de UX y desarrollo:

### 💡 1. Accesibilidad en Campo (Tema Claro / Modo Sol)

- **Situación:** Los ingenieros residentes registran datos en obra civil bajo la luz directa del sol. Las pantallas oscuras generan reflejos que dificultan ver la información en dispositivos móviles.
- **Sugerencia:** Si bien el Modo Oscuro es el predeterminado por su belleza estética, se recomienda construir el sistema con variables CSS básicas que permitan, en un futuro cercano, activar un **Modo Claro (Light Mode)** o un **Modo de Alto Contraste** para trabajo en campo diurno.

> **Referencia base:** la propuesta visual original (`Diseños UI EjecutaTrack.pdf`, Sprint 0) contiene 3 pantallas diseñadas: **Pantalla 1 — Login**, **Pantalla 2 — Dashboard General** y **Pantalla 3 — Crear Nuevo Contrato**. Las observaciones siguientes parten de ese PDF.

### 💡 2. Consistencia de Tema en el Login (corregido tras revisar el PDF original)

- **Situación:** En la _Pantalla 1_ del boceto, la tarjeta **blanca de la izquierda es el diseño real de EjecutaTrack** ("Iniciar Sesión / Ingresar al sistema"). La tarjeta **oscura de la derecha NO es un diseño propio**: es una imagen de referencia de terceros (`ivyforms.com`, ver la última diapositiva "Image Sources") con marca "Signal", acento cian y login con GitHub — nada de eso pertenece a EjecutaTrack.
- **Inconsistencia detectada:** el boceto mezcla temas — el Login es **claro (tarjeta blanca)** mientras que el Dashboard y Crear Contrato son **oscuros**. El concepto rector es "Premium Dark Mode", por lo que la entrada debería ser oscura para no romper la identidad.
- **Sugerencia:** Diseñar el **Login en Modo Oscuro** como canónico (tomando solo la _estética_ de acento neón, pero con el lima de EjecutaTrack y sin GitHub). La tarjeta blanca se reutiliza como la **variante de Modo Claro/Campo** (§6–§7). Con la tokenización es el mismo componente cambiando `data-theme`, no dos diseños.

### 💡 3. Semántica de los Colores de la Barra de Avance

- **Situación:** En el Dashboard (Pantalla 2), la barra de progreso de "Vía Principal Sur" es roja porque el contrato está "Suspendido" (confirmado en el PDF).
- **Sugerencia:** Separar el color de la barra de avance del color de estado del contrato. Una barra de avance roja suele indicar "Peligro/Retraso" en cronograma. Si el contrato está suspendido pero su avance físico acumulado es correcto, la barra debería ser neutra (ej. verde o azul), y el estado "Suspendido" reflejarse únicamente en el badge superior. Esto evita diagnósticos confusos a simple vista. _(Con la programación ya modelada, la barra incluso puede pasar a rojo de forma legítima cuando haya atraso real de cronograma — ver `FINANCIAL_FORMULAS.md` §4.)_

### 💡 4. Formulario de Creación (Pantalla 3) — campos faltantes

- **Situación:** El formulario diseñado contiene: Nombre, Número, Entidad, Estado Inicial, Valor Inicial, Fecha Inicio y Terminación. **Faltan dos campos** que el `PRODUCT_REQUIREMENTS.md` §3 exige: **Ubicación / Obra** y **Observaciones**.
- **Sugerencia:** Agregar ambos campos (opcionales) al formulario. Añadir además marcadores de obligatorios con asterisco (`*`) en Nombre, Número, Entidad, Valor Inicial y fechas, dejando claros los opcionales.

### 💡 5. Navegación: falta un App Shell escalable

- **Situación:** El Dashboard (Pantalla 2) solo tiene una **barra superior** (logo + "Nuevo Contrato" + ícono de usuario). El MVP tendrá 7 módulos (contratos, presupuesto, programación/avance, costos, dashboard financiero, subcontratistas, reportes) que **no caben** en una sola barra superior.
- **Sugerencia:** Diseñar un **App Shell** con navegación lateral (sidebar) colapsable + barra superior contextual. Es la pieza estructural que sostiene casi todas las pantallas y debe diseñarse **antes** que las vistas internas (ver inventario §9 y orden de handoff §10).

---

## 6. Design Tokens (Base Obligatoria — Theming)

Para soportar Modo Oscuro (default), Modo Claro y Alto Contraste **sin reescribir componentes**, todos los colores se consumen como **variables CSS semánticas**, no como valores fijos en las clases. Tailwind se configura para leer estas variables. Los componentes usan tokens semánticos (`bg-surface`, `text-muted`), nunca un hex directo.

```css
:root,
[data-theme='dark'] {
  /* Modo Oscuro — default */
  --color-background: #0c0d0e;
  --color-surface: #18191b;
  --color-surface-hover: #222326;
  --color-border: #2e3033;
  --color-text: #ffffff;
  --color-text-muted: #a3a8b0;
  --color-primary: #d4ff70;
  --color-primary-hover: #c2f05a;
  --color-on-primary: #0c0d0e;
  --color-success: #d4ff70;
  --color-warning: #f5c451;
  --color-danger: #ef4444;
  --color-info: #3b82f6;
}

[data-theme='light'] {
  /* Modo Claro / Campo (alto contraste diurno) */
  --color-background: #f4f6f8;
  --color-surface: #ffffff;
  --color-surface-hover: #eef1f4;
  --color-border: #d3d8de;
  --color-text: #0c0d0e;
  --color-text-muted: #5b626b;
  --color-primary: #4d7c0f; /* verde con contraste AA sobre blanco para texto/acentos */
  --color-primary-hover: #3f6a0c;
  --color-on-primary: #ffffff;
  --color-success: #2f7d32;
  --color-warning: #b8860b;
  --color-danger: #dc2626;
  --color-info: #2563eb;
}
```

- **Regla de contraste (WCAG AA):** texto normal ≥ 4.5:1, texto grande/UI ≥ 3:1. El verde neón `#d4ff70` **solo** se usa como acento/relleno con texto oscuro encima — **nunca** como texto sobre fondo claro.
- El cambio de tema es solo togglear `data-theme` en `<html>`; persistir la preferencia del usuario.

### Escala de Espaciado y Tipografía

- **Espaciado (base 4px):** usar exclusivamente la escala `4 · 8 · 12 · 16 · 24 · 32 · 48`. Sin valores arbitrarios.
- **Radios:** `rounded-lg` (8px) inputs/botones · `rounded-xl` (12px) tarjetas.
- **Escala tipográfica:** la ya definida en §3. Para datos numéricos en tablas, usar `font-variant-numeric: tabular-nums` (alineación de dígitos).

---

## 7. Patrón de Tablas de Datos Densas (Componente Crítico)

Es el componente **más reutilizado** de la app (presupuesto, costos, avances, cortes). Especificación base:

- **Alineación:** texto a la izquierda; **valores monetarios, cantidades y porcentajes a la derecha** con `tabular-nums`.
- **Densidad:** filas compactas (`py-2.5`), separador sutil `border-border`, hover de fila `bg-surface-hover`.
- **Encabezado fijo (sticky):** en tablas largas, el `thead` permanece visible al hacer scroll vertical.
- **Fila de totales:** fija al pie, tipografía `font-bold`, fondo `surface`.
- **Formato de moneda:** locale `es-CO`, separador de miles, símbolo `$` (ej. `$ 7.600.000`). El formateo es responsabilidad de un helper único compartido.
- **Responsive móvil:** la tabla **no** se desborda; en pantallas pequeñas colapsa a tarjetas apiladas (patrón "table → cards") o habilita scroll horizontal con la primera columna fija. Definir cuál por cada tabla.
- **Alertas en celda:** las reglas de negocio (ej. "Mayor Cantidad Ejecutada", "Programación Excedida", cobro de subcontratista > avance) se señalan con un ícono/badge `warning` en la celda, no solo con color.

---

## 8. Estados Obligatorios por Pantalla

Toda vista que consulte datos **debe** diseñar sus 4 estados (exigido por `QA_CHECKLIST.md` §2 y `SPEC_TEMPLATE.md` §3):

| Estado    | Tratamiento                                                                                       |
| :-------- | :------------------------------------------------------------------------------------------------ |
| **Carga** | Skeletons con la forma del contenido (no spinners genéricos en listas/tablas).                    |
| **Vacío** | Ilustración/ícono + mensaje + acción primaria (ej. "Aún no tienes contratos · + Nuevo contrato"). |
| **Error** | Mensaje claro + botón "Reintentar"; nunca pantalla en blanco.                                     |
| **Éxito** | Toast/confirmación al guardar; el botón de envío se deshabilita durante la transmisión.           |

---

## 9. Inventario de Pantallas (Backlog para el UI)

Estado de diseño respecto a la propuesta visual existente (slides) y a los módulos del `PRODUCT_REQUIREMENTS.md`:

| #   | Pantalla / Flujo                              | Hito | Estado de diseño      | Notas para el UI                                                                                            |
| :-- | :-------------------------------------------- | :--: | :-------------------- | :---------------------------------------------------------------------------------------------------------- |
| 1   | **Login**                                     |  1   | ✅ Listo (Pantalla 1) | Rehacer en Modo Oscuro como canónico; la tarjeta blanca = variante Modo Claro (§5.2). Sin login con GitHub. |
| 2   | **Registro (Sign up)**                        |  1   | 🟡 Parcial            | Derivar del login; faltan campos (nombre, confirmar contraseña) y validaciones.                             |
| 3   | **Listado de Contratos (Dashboard inicial)**  |  1   | ✅ Listo (Pantalla 2) | Aplicar fix de barra de avance neutra ≠ estado (§5.3). Falta envolver en el App Shell.                      |
| 4   | **Crear / Editar Contrato**                   |  1   | ✅ Listo (Pantalla 3) | Agregar campos faltantes (Ubicación, Observaciones) + marcadores de obligatorios (§5.4).                    |
| 5   | **Configuración AIU + IVA**                   |  1   | 🔴 Pendiente          | AIU: 3 inputs %. IVA: input % (default 19). Ver `FINANCIAL_FORMULAS.md`.                                    |
| 6   | **Deducciones — Lista Configurable**          |  1   | 🔴 Pendiente          | **Lista dinámica**: agregar/editar/eliminar filas (nombre + %). Patrón clave nuevo.                         |
| 7   | **Gestión de Colaboradores**                  |  1   | 🔴 Pendiente          | Invitar por correo + selector de rol; lista de miembros; revocar.                                           |
| 8   | **Presupuesto: capítulos + ítems (tabla)**    |  2   | 🔴 Pendiente          | Usa patrón de tabla densa (§7) + fila de totales y peso %.                                                  |
| 9   | **Crear / Editar Ítem de obra**               |  2   | 🔴 Pendiente          | Form con cálculo de total en vivo.                                                                          |
| 10  | **Programación (planeado por periodos)**      |  3   | 🔴 Pendiente          | Definir cantidad planeada por ítem/periodo. Concepto visual nuevo.                                          |
| 11  | **Reporte de Avance Físico**                  |  3   | 🔴 Pendiente          | Form de campo → priorizar usabilidad móvil + Modo Claro.                                                    |
| 12  | **Costos / Egresos (lista + filtros + form)** |  4   | 🔴 Pendiente          | Filtro por fecha/categoría; 8 categorías; tabla densa.                                                      |
| 13  | **Dashboard Técnico-Financiero**              |  5   | 🔴 Pendiente          | KPIs + semáforo + gráfico de barras (Ppto vs. Real) + pastel (costos). **Pantalla estrella.**               |
| 14  | **Subcontratistas + Cortes de pago**          |  6   | 🔴 Pendiente          | Badges de estado, check de seguridad social, alerta de sobre-cobro.                                         |
| 15  | **Reportes / Exportación**                    |  7   | 🔴 Pendiente          | Vista previa + export PDF/CSV.                                                                              |
| —   | **App Shell (Sidebar + Topbar, responsive)**  |  1   | 🔴 Pendiente          | Navegación global; bloquea todas las demás. **Diseñar primero.**                                            |

✅ Listo = hay referencia visual aprobada · 🟡 Parcial = derivable de una existente · 🔴 Pendiente = requiere diseño nuevo.

---

## 10. Qué Necesitamos del UI (Entregables / Handoff)

Orden recomendado para no bloquear el desarrollo:

1. **Fundaciones primero (1 entrega):** confirmar paleta de tokens (§6) incluido **Modo Claro/Campo**, escala de espaciado, set de íconos y elevación. Sin esto, todo lo demás se rehace.
2. **App Shell + patrón de tabla densa (§7):** son la base estructural de casi todas las pantallas; diseñarlos antes que las vistas individuales.
3. **Pantallas por orden de Hito** (tabla §9), entregando cada una con sus **4 estados** (§8) y sus **versiones desktop + móvil** (mín. 320px).
4. **Especificación de gráficos** del dashboard (barras + pastel) usando la paleta y respetando la semántica de color (avance ≠ estado, §5.3).
5. **Patrones de formulario:** marcadores de obligatorios, presentación de errores de validación bajo el campo, **lista dinámica** (deducciones, pantalla #6) y diálogos de confirmación para acciones de riesgo (editar contrato en ejecución, eliminar ítem).
6. **Formato de entrega:** Figma con componentes/variantes vinculados a los tokens, breakpoints definidos (móvil/desktop), y _redlines_ o specs de espaciado para el dev. Idealmente, nombres de componentes alineados con `src/components/ui` (`Button`, `Input`, `Card`, `Table`, `Modal`, `Badge`).

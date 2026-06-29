# Brief de Diseño UI — Entregables 1 y 2 (1 página)

**Proyecto:** EjecutaTrack — control técnico-financiero de contratos de obra civil (web responsive, B2B).
**Para:** Diseñador/a UI.
**Lee primero:** `DESIGN_SYSTEM.md` (tokens §6, tablas §7, estados §8, inventario §9) y el boceto `docs/design/Disenos-UI-EjecutaTrack-Sprint0.pdf`.

## Objetivo

Cerrar las **fundaciones visuales** y el **App Shell** antes de diseñar las 12 pantallas pendientes. Estas dos entregas desbloquean todo lo demás; si se hacen mal, todo se rehace.

## Entregable 1 — Fundaciones (1 archivo Figma)

- Confirmar/ajustar la **paleta de tokens** de `DESIGN_SYSTEM.md §6` en sus 3 temas: **Oscuro (default)**, **Claro** y **Campo/Alto contraste** (para residentes bajo el sol).
- **Tipografía:** `Inter` (no Geist). Números con `tabular-nums`.
- **Escala de espaciado** base 4px (4·8·12·16·24·32·48) y radios (8/12px).
- **Componentes base** como variantes vinculadas a tokens: `Button` (primario/secundario, estados hover/focus/disabled/loading), `Input` (normal/focus/error), `Badge` de estado (ejecución/planificación/suspendido/liquidado), `Card`, `ProgressBar`, `Toast`.
- Set de **íconos** (recomendado: Lucide) y estilo de elevación.

## Entregable 2 — App Shell + Tabla densa

- **App Shell** según `PROMPT_AppShell.md` (sidebar colapsable + topbar, nav de 2 niveles global/contrato, toggle de tema, responsive desktop + móvil).
- **Patrón de Tabla de datos densa** (`DESIGN_SYSTEM.md §7`): alineación de números a la derecha, encabezado sticky, fila de totales, formato `es-CO` ($ 1.234.567), colapso a tarjetas en móvil, alertas en celda.

## Reglas / qué NO hacer

- **Login en Modo Oscuro** canónico (la tarjeta blanca del boceto = variante Modo Claro). **Sin login con GitHub** (era una imagen de referencia de terceros).
- Color de **barra de avance ≠ color de estado** del contrato (ver §5.3).
- El acento lima `#d4ff70` solo como relleno/acento con texto oscuro; **nunca** como texto sobre fondo claro (contraste AA).
- Toda vista con datos debe entregar sus **4 estados**: carga (skeleton), vacío, error (con reintentar), éxito.

## Formato de entrega

Figma con componentes/variantes ligados a tokens, frames **desktop + móvil (mín. 320px)**, breakpoints definidos y nombres alineados a `src/components/ui` (`Button`, `Input`, `Card`, `Table`, `Modal`, `Badge`).

## Criterios de aceptación

- [ ] Cambiar de tema = solo cambiar `data-theme` (mismo componente, no rediseño).
- [ ] Contrastes cumplen WCAG AA.
- [ ] El App Shell soporta los 7 módulos sin saturarse.
- [ ] La tabla densa no se desborda en 320px.
- [ ] Cada componente entregado incluye sus estados.

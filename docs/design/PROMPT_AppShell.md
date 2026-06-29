# Prompt — Diseño del App Shell de EjecutaTrack

> Pega este prompt en tu herramienta de diseño con IA (o úsalo como brief para un diseñador). Está autocontenido.

---

Diseña el **App Shell** (marco de navegación global) de **EjecutaTrack**, una aplicación web B2B para el control técnico y financiero de contratos de obra civil. Usuarios: directores de obra, ingenieros residentes, interventores y contratistas.

## Estética

- **Premium Dark Mode** como tema por defecto, con acento **verde lima neón `#d4ff70`**.
- Tokens (Modo Oscuro): fondo `#0c0d0e`, superficies `#18191b` (hover `#222326`), bordes `#2e3033`, texto `#ffffff`, texto secundario `#a3a8b0`, acento `#d4ff70` (texto sobre acento: `#0c0d0e`).
- Debe soportar también **Modo Claro / Campo** (alto contraste para uso bajo el sol): fondo `#f4f6f8`, superficie `#ffffff`, texto `#0c0d0e`, acento `#4d7c0f`.
- Tipografía **Inter**. Esquinas redondeadas (8–12px). Estilo técnico, limpio, profesional. Íconos estilo Lucide.

## Estructura del Shell

1. **Sidebar izquierdo, colapsable** (expandido ~240px / colapsado ~64px solo íconos):
   - Arriba: logo "EjecutaTrack" (lima en "Track").
   - **Navegación de 2 niveles:**
     - _Nivel global_ (sin contrato seleccionado): `Inicio / Mis Contratos`, `Configuración`.
     - _Nivel contrato_ (cuando hay un contrato abierto): un selector/breadcrumb con el nombre del contrato + su badge de estado, y debajo los módulos del contrato: **Resumen**, **Presupuesto**, **Programación y Avance**, **Costos**, **Subcontratistas**, **Dashboard Financiero**, **Reportes**.
   - Ítem activo resaltado con acento lima (barra lateral o fondo sutil `rgba(212,255,112,0.1)`); estados hover y focus visibles.
   - Abajo: avatar + nombre de usuario + rol, y acceso a cerrar sesión.
2. **Barra superior (topbar):**
   - Izquierda: botón de colapsar sidebar + breadcrumb contextual (ej. "Contratos / Placa Huella / Costos").
   - Derecha: buscador, **toggle de tema** (oscuro/claro/campo), botón primario contextual (ej. "+ Nuevo Contrato"), menú de usuario.
3. **Área de contenido:** a la derecha, con padding generoso; es donde se montan las pantallas. Muestra un placeholder representativo (ej. el listado de contratos en tarjetas).

## Estados a entregar

- Sidebar **expandido** y **colapsado**.
- Tema **oscuro** y **claro/campo** (mismo layout, distintos tokens).
- **Responsive móvil (≤768px):** el sidebar se convierte en un **drawer** que se abre con un botón hamburguesa; la topbar se compacta. Mostrar el frame móvil (375px).
- Ítem de navegación: normal / hover / activo.

## Requisitos

- Contraste WCAG AA. El lima solo como acento/relleno con texto oscuro encima, nunca como texto sobre claro.
- Foco de teclado visible (accesibilidad).
- El shell debe **escalar a 7 módulos** sin saturarse.
- Nombres de capas/componentes claros para handoff a desarrollo (React + Tailwind).

## Entregables

Frames: **Desktop (1440px)** con sidebar expandido y colapsado, en tema oscuro y claro; **Móvil (375px)** con drawer abierto y cerrado. Componentes reutilizables (NavItem, Sidebar, Topbar, UserMenu, ThemeToggle) como instancias vinculadas a estilos/tokens.

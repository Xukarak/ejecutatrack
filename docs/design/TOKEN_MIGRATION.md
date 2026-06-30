# Migración a Tokens Semánticos (Modo Claro / Campo)

Objetivo: que toda la UI use **tokens semánticos** (definidos en `src/app/globals.css`) en lugar
de utilidades fijas de Tailwind (`neutral-*`, `text-white`), para que los temas **Oscuro
(default) · Claro · Campo** funcionen solo cambiando `data-theme` (gestionado por `next-themes`).

El toggle de tema vive en la topbar del App Shell (`src/components/layout/ThemeToggle.tsx`).

## Tabla de mapeo (clase fija → token)

| Antes (fijo)                                    | Después (token)      |
| :---------------------------------------------- | :------------------- |
| `text-white`                                    | `text-foreground`    |
| `text-neutral-200/300` (labels)                 | `text-muted`         |
| `text-neutral-400`                              | `text-muted`         |
| `text-neutral-500/600/700`                      | `text-subtle`        |
| `border-neutral-800/850`                        | `border-border`      |
| `bg-neutral-900` (inputs)                       | `bg-input`           |
| `bg-neutral-800` (botón secundario, avatar)     | `bg-surface-hover`   |
| `bg-[#101113]` (sidebar)                        | `bg-sidebar`         |
| `placeholder-neutral-500`                       | `placeholder-subtle` |
| `bg-surface` / `bg-background` / `text-primary` | ya eran tokens ✓     |

> Regla: el acento lima (`--color-primary`) cambia a un verde con contraste AA en claro/campo;
> nunca uses lima como texto sobre fondo claro. Los `status-*` ya están tematizados.

## Estado de migración por pantalla

- [x] App Shell (sidebar + topbar) — `components/layout/AppShell.tsx`
- [x] Login — `app/(auth)/login/page.tsx`
- [x] Registro — `app/(auth)/registro/page.tsx`
- [x] Dashboard (listado de contratos) — `app/(dashboard)/page.tsx` + `loading.tsx`
- [x] Crear contrato — `app/(dashboard)/contratos/nuevo/page.tsx`
- [x] Editar contrato — `app/(dashboard)/contratos/[id]/editar/page.tsx`
- [x] Configuración (AIU/IVA/deducciones/colaboradores) — `.../configuracion/page.tsx`
- [x] Presupuesto — `.../presupuesto/page.tsx`
- [x] Programación y avance (page + `AvanceTab` + `ComparacionTab`)
- [x] Costos — `.../costos/page.tsx`

**Migración completa ✅** — `grep` confirma 0 clases fijas `neutral-*`/`white` en `src/`.
Pendiente menor: revisar a ojo en los 3 temas y decidir si los acentos fijos `red/blue`
(estados de error/info) deben volverse tokens semánticos.

## Cómo continuar (por archivo)

1. Reemplazar las clases según la tabla de mapeo (la mayoría son `replace_all`).
2. Revisar a ojo en los 3 temas (toggle en la topbar) que el contraste sea correcto.
3. Para colores puntuales sin token (ej. `bg-blue-500`, `text-red-500`), evaluar si deben
   volverse semánticos o están bien como acento fijo.
4. Verificar `npm run build` + `npm run lint`.

# EjecutaTrack 🚀

EjecutaTrack es una aplicación profesional orientada al control técnico, financiero y administrativo de contratos de obra civil, infraestructura y vías. Su propósito es sincronizar la programación inicial de un contrato con el avance real ejecutado en campo, permitiendo visualizar la rentabilidad del proyecto, los costos reales, los pagos a subcontratistas, el cumplimiento de seguridad social y el impacto de impuestos, retenciones y estampillas en tiempo real.

---

## 🛠️ Stack Tecnológico

El proyecto está diseñado bajo un enfoque moderno, tipado y de alto rendimiento:

- **Frontend:** [Next.js](https://nextjs.org/) (React framework, App Router)
- **Lenguaje:** [TypeScript](https://www.typescriptlang.org/) (Tipado estático y robustez)
- **Estilos:** [Tailwind CSS](https://tailwindcss.com/) (Diseño responsivo y ágil)
- **Base de Datos & Autenticación:** [Supabase](https://supabase.com/) / PostgreSQL (Backend-as-a-Service, base de datos relacional y autenticación segura)
- **Testing:** [Vitest](https://vitest.dev/) (Unitario y de componentes), [Playwright](https://playwright.dev/) (Pruebas End-to-End)
- **Calidad de Código:** ESLint, Prettier y Husky (Pre-commit hooks)

---

## 📂 Estructura de Directorios Propuesta

```text
ejecutatrack/
├── .github/                 # Plantillas de Issues, Pull Requests y Workflows CI/CD
│   ├── workflows/           # Configuración de GitHub Actions para Integración Continu
│   └── ISSUE_TEMPLATE/      # Plantillas de reporte de errores y nuevas características
├── docs/                    # Especificaciones funcionales y documentación del proyecto
│   ├── architecture/        # Documentos de arquitectura y modelos de datos
│   └── specs/               # Especificaciones funcionales (SDDs y BDDs) por módulo
├── public/                  # Archivos estáticos y assets de la aplicación
├── src/                     # Código fuente principal
│   ├── app/                 # Rutas y páginas de Next.js (App Router)
│   ├── components/          # Componentes globales y reutilizables (Botones, Modales, etc.)
│   ├── features/            # Lógica modular de negocio (Contratos, Costos, Dashboard)
│   ├── hooks/               # Custom hooks de React
│   ├── lib/                 # Inicialización de clientes y librerías externas (Supabase, etc.)
│   ├── services/            # Servicios de conexión con APIs y base de datos
│   ├── styles/              # Archivos de estilos y configuración CSS global
│   └── types/               # Definición de tipos globales de TypeScript
└── tests/                   # Suite de pruebas automatizadas
    ├── unit/                # Pruebas unitarias de utilidades y helpers
    ├── components/          # Pruebas de componentes de UI
    └── e2e/                 # Pruebas End-to-End
```

---

## 🪵 Flujo de Trabajo en Git

Para mantener la estabilidad del código, se sigue una rama estructurada de Git:

1. **`main`**: Rama estable y productiva. Solo se actualiza mediante merges aprobados desde `develop` o parches críticos (`hotfix/*`).
2. **`develop`**: Rama de integración. Aquí se unen todas las características probadas antes de ser enviadas a producción.
3. **`feature/nombre-funcionalidad`**: Rama de desarrollo de nuevas características. Se desprende de `develop` y vuelve a ella mediante un Pull Request.
4. **`bug/descripcion-error`**: Rama dedicada a solucionar bugs específicos identificados en la rama de integración.

### Ciclo de Desarrollo de una Tarea (Definition of Ready a Done)

1. Se asigna una **Issue** detallada en GitHub con criterios de aceptación claros.
2. Se crea una rama local partiendo de `develop`: `git checkout -b feature/mi-tarea`.
3. Se desarrolla la lógica implementando **especificaciones funcionales (SDD)** y pruebas críticas.
4. Se verifica localmente la calidad (Linter, Formatter y Tests).
5. Se abre un **Pull Request (PR)** hacia la rama `develop` utilizando la plantilla oficial.
6. Se requiere aprobación y resolución del control de calidad (**QA**) antes de integrarse.

---

## 🚀 Configuración del Entorno de Desarrollo

### Prerrequisitos

- Node.js (v18 o superior; el proyecto se prueba con v22).
- npm.

### Pasos iniciales

1. Clonar el repositorio.
2. Ejecutar `npm install` para instalar dependencias (configura Husky automáticamente vía `prepare`).
3. Copiar `.env.example` a `.env.local` y completar las credenciales de Supabase a partir del Hito 1 (ver `ARCHITECTURE.md`).
4. Correr el servidor de desarrollo local mediante `npm run dev`.
5. Ejecutar los tests con `npm run test` (watch) o `npm run test:run` (una vez).

### Scripts disponibles

- `npm run dev` — servidor de desarrollo.
- `npm run build` — build de producción.
- `npm run lint` — ESLint.
- `npm run format` / `npm run format:check` — Prettier (escribir / verificar).
- `npm run test` / `npm run test:run` — Vitest.

### Calidad automática

- **Pre-commit (Husky + lint-staged):** antes de cada commit se corren ESLint y Prettier sobre los archivos modificados.
- **Integración Continua (GitHub Actions):** cada PR/push a `develop` o `main` ejecuta lint + format:check + tests + build (ver `.github/workflows/ci.yml` y `TEST_STRATEGY.md`).

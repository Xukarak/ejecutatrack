# SPEC-01: Autenticación y Acceso B2B

Este documento define la especificación de comportamiento y diseño técnico para el módulo de Autenticación de **EjecutaTrack** (Hito 1 - v0.1.0).

---

## 1. Información General

- **Funcionalidad:** Autenticación básica de usuarios (Login, Registro, Recuperación, Logout).
- **Issue Relacionado:** #7, #8, #9
- **Responsable Técnico:** Integrante 2 / Integrante 3
- **Versión Objetivo:** v0.1.0-alpha

---

## 2. Historias de Usuario (BDD)

### Historia 1: Registro de Cuenta Nueva

- **Dado** que un director o ingeniero no tiene una cuenta activa en el sistema,
- **Cuando** ingresa su nombre, un correo electrónico corporativo válido, y una contraseña de mínimo 6 caracteres,
- **Entonces** el sistema crea su perfil seguro en Supabase Auth y redirige al usuario al Dashboard general con la sesión iniciada.

### Historia 2: Inicio de Sesión

- **Dado** que un usuario ya posee una cuenta registrada,
- **Cuando** ingresa sus credenciales correctas en la pantalla de login,
- **Entonces** el sistema valida la sesión contra Supabase y lo redirige a la lista de sus contratos.

### Historia 3: Intento de Acceso no Autenticado

- **Dado** que un usuario intenta escribir directamente la URL de una ruta protegida (ej: `/contratos`),
- **Cuando** no tiene una sesión activa en el navegador,
- **Entonces** el middleware de Next.js intercepta la petición y lo redirige automáticamente a la pantalla de `/login`.

---

## 3. Especificaciones de Interfaz y Comportamiento (UI/UX)

- **Rutas de Next.js:**
  - Login: `/login` (Pública)
  - Registro: `/registro` (Pública)
  - Dashboard: `/` o `/contratos` (Protegida por middleware)

### Elementos Clave de la Pantalla (Look & Feel)

Basado en la propuesta UX/UI aprobada:

- Fondo: `#0c0d0e` (ultra-oscuro)
- Caja del Formulario: Tarjeta oscura de fondo `#18191b` con borde neutral-800.
- Inputs: Fondo `#0c0d0e`, borde sutil que cambia a verde neón (`#d4ff70`) al recibir el foco (`focus:border-primary`).
- Botón de envío: Fondo `#d4ff70` con texto oscuro, deshabilitado visualmente y mostrando un spinner mientras la petición está en curso (`loading`).

### Estados de la Interfaz

1. **Carga (Loading):** Durante la llamada asíncrona de autenticación, el botón muestra el spinner de carga y se deshabilita para evitar envíos dobles.
2. **Error (Error States):** Si las credenciales son incorrectas, o el correo ya existe, se muestra un banner de error debajo del título del formulario con fondo rojo suave (`bg-status-suspendido-bg`) y texto rojo brillante.

---

## 4. Diseño Técnico y Base de Datos

- **Tablas involucradas:** `auth.users` (gestionada internamente por Supabase) y `public.profiles` (esquema público relacional).
- **Flujo técnico:** Al registrar un usuario exitosamente en `auth.users`, se dispara de forma automática el trigger de Postgres `on_auth_user_created` que inserta una fila espejo con el `full_name` en la tabla `public.profiles` usando el mismo ID.
- **Sesión:** Manejada por las cookies de sesión del cliente de Supabase (`@supabase/ssr` o client SDK) y el middleware de Next.js.

---

## 5. Criterios de Aceptación Funcionales

- [ ] El campo de contraseña debe tener como mínimo 6 caracteres en el registro.
- [ ] El correo ingresado debe cumplir con un formato sintáctico de email válido (Regex estándar).
- [ ] No se permite duplicación de correos. Si el correo ya existe, el sistema debe arrojar un error legible para el usuario.
- [ ] Al hacer clic en "Cerrar sesión", el token del navegador se destruye y el usuario es redirigido inmediatamente a `/login`.

---

## 6. Plan de Pruebas (Casos de Prueba)

### Pruebas Unitarias (Vitest)

- **Caso 1: Validación de formato de email**
  - Entrada: `"ingeniero@constructora.com"` -> Resultado: `true`
  - Entrada: `"ingeniero.com"` -> Resultado: `false`
- **Caso 2: Validación de longitud de clave**
  - Entrada: `"12345"` -> Resultado: `false`
  - Entrada: `"123456"` -> Resultado: `true`

### Pruebas de Componentes

- **Formulario de Login:**
  - Simular clic en "Ingresar al sistema" con campos vacíos -> Comprobar que los mensajes de error de validación local se muestren de inmediato y no se haga la llamada al servicio.

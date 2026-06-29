# QA_CHECKLIST.md — Checklist de Control de Calidad

Este documento define la lista de verificación obligatoria que el equipo técnico y de control de calidad debe validar antes de marcar un Issue como **Done (Terminado)** e integrarlo en la rama de producción.

---

## 1. Validación General del Código

- [ ] **Compilación:** El proyecto compila localmente de forma limpia sin alertas de TypeScript (`npm run build`).
- [ ] **Linter:** No existen errores de estilo ni advertencias no justificadas de ESLint (`npm run lint`).
- [ ] **Formatter:** El código se encuentra formateado uniformemente según las reglas del proyecto (`npm run format`).
- [ ] **Pruebas Automatizadas:** Todas las pruebas unitarias e integración de la suite corren en verde (`npm run test:run`).
- [ ] **Rendimiento de Carga:** La página o vista carga en menos de 2 segundos en un entorno local emulado con red lenta.

---

## 2. Validación de Interfaz de Usuario (UI/UX)

- [ ] **Diseño Visual:** El componente o pantalla respeta la paleta de colores, tipografías, márgenes y espaciados definidos en el sistema de diseño.
- [ ] **Responsive:** La interfaz se adapta correctamente a pantallas de dispositivos móviles (mínimo 320px de ancho) y monitores de escritorio (hasta 1920px), sin desbordes horizontales ni textos superpuestos.
- [ ] **Micro-animaciones:** Los botones, enlaces e inputs cuentan con estados de hover, focus y active suaves y perceptibles.
- [ ] **Estados Especiales:** Se implementaron estados visuales de:
  - **Carga (Loading):** Skeletons, spinners o barras de carga visibles durante llamadas asíncronas.
  - **Vacío (Empty States):** Mensaje amigable e indicativo si una lista o consulta no devuelve registros.
  - **Error (Error States):** Alertas claras cuando falla la red o el guardado de datos, con opción de reintentar.
  - **Éxito (Success States):** Retroalimentación positiva (check, toast, o mensaje) al guardar cambios de forma exitosa.

---

## 3. Validación Funcional y de Datos

- [ ] **Reglas de Negocio:** La lógica responde exactamente a los requerimientos de la Especificación Funcional (SPEC).
- [ ] **Cálculos Matemáticos:** Se auditaron manualmente los cálculos (porcentajes de avance, IVA, deducciones y utilidades) validando que no tengan errores de redondeo de punto flotante.
- [ ] **Manejo de Formularios:**
  - Los campos obligatorios están marcados e impiden el envío de datos vacíos.
  - Se validan formatos de campos específicos (email, números, fechas coherentes).
  - Los botones de envío se deshabilitan durante la transmisión de datos para evitar envíos duplicados.
- [ ] **Seguridad e Integridad:**
  - El usuario no autenticado no puede acceder a los datos.
  - Las políticas RLS de Supabase bloquean accesos a IDs de contrato de otros usuarios.
  - Se previenen inyecciones de datos o scripting no deseado.

---

## 4. Criterios de Aceptación de Pull Requests (PR)

Antes de fusionar (merge) a la rama `develop`:

- [ ] La PR incluye capturas de pantalla o grabaciones cortas si se modificaron elementos visuales.
- [ ] La PR describe claramente qué cambio introduce y qué Issue de GitHub resuelve.
- [ ] Se ejecutaron pruebas manuales simulando comportamientos inusuales del usuario (ej. dar doble clic rápido en guardar, ingresar valores extremadamente grandes, retroceder de página abruptamente).
- [ ] El CHANGELOG fue actualizado si el cambio afecta la versión pública del MVP.
- [ ] Al menos un integrante humano del equipo técnico realizó el Code Review y aprobó los cambios.

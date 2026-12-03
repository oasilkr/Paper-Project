# Polymorph — Inventario 02: verificación de componentes

Estado: **documento de trabajo**. Verificación realizada el 2026-10-12 contra `github.com/PolymerElements/<nombre>`.

Qué significa cada columna:

- **Repo**: si existe un repositorio con ese nombre (HTTP 200). Si no existe, se indica dónde vive el elemento o si no se ha encontrado.
- **Archivado**: consultado en la API de GitHub solo donde se indica. Lo no consultado queda como *pendiente*.
- **Decisión preliminar**: no es definitiva. Se confirmará al leer el código fuente (sección 7 del documento de requisitos). Usa la matriz del documento: REUTILIZAR, ADAPTAR, MODERNIZAR, REEMPLAZAR, ELIMINAR.

Reglas de nombrado acordadas, en orden de prioridad:

1. **Mantener los prefijos de familia existentes** (`paper-`, `iron-`, `neon-`, `gold-`). Es la regla principal.
2. Si un componente nuevo no tiene equivalente y hay que crearlo por fuerza mayor, usa el prefijo de la familia a la que pertenece.
3. No se crean variables que ya existan. Por ejemplo, se usa `--shadow-elevation-2dp` y no `--paper-elevation-2dp`.
4. No se usa `--polymorph-*`.

---

## 1. Hallazgos que cambian el inventario original

| Elemento del inventario | Hallazgo | Acción |
|---|---|---|
| `paper-textarea` (POR VERIFICAR) | Repo `PolymerElements/paper-textarea` no existe (404). | Confirmar. Sigue como POR VERIFICAR. |
| `iron-validator` (EXISTENTE) | El repo es `iron-validator-behavior`; el archivo principal es `iron-validatable-behavior.js`. | Corregir nombre en el inventario. |
| `iron-positioning-behavior` (EXISTENTE) | El repo no existe (404). No se ha localizado en otro repo. | Pasar a POR VERIFICAR. |
| `neon-animatable`, `neon-animation-behavior`, `neon-animatable-behavior`, `neon-shared-element-animatable-behavior`, `neon-animations` (EXISTENTE) | No son repos propios. Están dentro de `neon-animation` como archivos `.js` (`neon-animatable.js`, `neon-animation-behavior.js`, etc.). | Corregir: viven en `neon-animation`. |
| `gold-cc-number-input` (EXISTENTE) | El repo no existe. No aparece en `gold-cc-input`. | Pasar a POR VERIFICAR. |
| `gold-cc-expiration-input`, `gold-cc-cvc-input` (EXISTENTE) | Repos existen (200). Pendiente comprobar si siguen en el mismo árbol que `gold-cc-input`. | Pendiente. |
| `paper-dialog-background-color` (requisito) | Existe, en `paper-dialog-behavior`. | Conservar. |
| `paper-dialog` | Su estilo está en `paper-dialog-behavior`. | Revisar ambos repos juntos. |

---

## 2. Familia Paper

| Componente | Repo | Archivado (API) | Decisión preliminar | Nota |
|---|---|---|---|---|
| paper-button | sí | sí | MODERNIZAR | Usa `--paper-material-elevation-*` |
| paper-icon-button | sí | pendiente | pendiente | |
| paper-fab | sí | pendiente | pendiente | |
| paper-card | sí | sí | MODERNIZAR | Fondo: `--paper-card-background-color` |
| paper-checkbox | sí | pendiente | pendiente | |
| paper-radio-button | sí | pendiente | pendiente | |
| paper-radio-group | sí | pendiente | pendiente | |
| paper-toggle-button | sí | pendiente | pendiente | |
| paper-slider | sí | pendiente | pendiente | |
| paper-input | sí | **no** | ADAPTAR | Único de Paper consultado que sigue activo |
| paper-textarea | **no** (404) | — | POR VERIFICAR | |
| paper-dropdown-menu | sí | sí | MODERNIZAR | Tokens `--paper-dropdown-menu-*` verificados |
| paper-listbox | sí | pendiente | pendiente | |
| paper-item | sí | pendiente | pendiente | |
| paper-menu | sí | pendiente | pendiente | |
| paper-tabs | sí | sí | MODERNIZAR | |
| paper-progress | sí | pendiente | pendiente | |
| paper-spinner | sí | pendiente | pendiente | |
| paper-dialog | sí | sí | MODERNIZAR | Estilos en `paper-dialog-behavior` (archivado) |
| paper-toast | sí | pendiente | pendiente | |
| paper-tooltip | sí | pendiente | pendiente | |
| paper-ripple | sí | pendiente | pendiente | |
| paper-toolbar | sí | pendiente | pendiente | |
| paper-header-panel | sí | pendiente | pendiente | |
| paper-drawer-panel | sí | pendiente | pendiente | |
| paper-scroll-header-panel | sí | pendiente | pendiente | |
| paper-material | sí | pendiente | ADAPTAR | Es la base del sistema de elevación |

Componentes POR HACER de la familia Paper (calendar, date-range-picker, time-picker, datetime-picker, table, combobox, multi-select, file-upload, tree, tree-select, transfer-list, stepper, timeline, kanban, split-view, command-palette, color-picker, rating, chip, stat-card, empty-state, skeleton): **sin cambios**. Se confirmará su diseño después de la auditoría.

---

## 3. Familia Iron

| Componente | Repo / ubicación | Decisión preliminar | Nota |
|---|---|---|---|
| iron-ajax | sí | pendiente | Activo |
| iron-a11y-keys | sí | pendiente | |
| iron-a11y-announcer | sí | pendiente | |
| iron-autogrow-textarea | sí | pendiente | |
| iron-collapse | sí | pendiente | |
| iron-form | sí | pendiente | |
| iron-icon | sí | pendiente | |
| iron-icons | sí | pendiente | |
| iron-image | sí | pendiente | |
| iron-input | sí | pendiente | |
| iron-list | sí | pendiente | Activo |
| iron-location | sí | pendiente | |
| iron-media-query | sí | pendiente | |
| iron-meta | sí | pendiente | |
| iron-pages | sí | pendiente | |
| iron-resizable-behavior | sí | pendiente | |
| iron-selector | sí | pendiente | |
| iron-validator | `iron-validator-behavior` | pendiente | Nombre corregido |
| iron-checked-element-behavior | sí | pendiente | |
| iron-menu-behavior | sí | pendiente | |
| iron-overlay-behavior | sí | pendiente | |
| iron-dropdown | sí | pendiente | Clave para la elevación de menús |
| iron-fit-behavior | sí | pendiente | |
| iron-positioning-behavior | **no** (404) | POR VERIFICAR | |
| iron-scroll-target-behavior | sí | pendiente | |
| iron-range-behavior | sí | pendiente | |

Componentes POR HACER de Iron (iron-data-grid, iron-virtual-list, etc.): **sin cambios**.

---

## 4. Familia Neon

| Componente | Repo / ubicación | Decisión preliminar | Nota |
|---|---|---|---|
| neon-animation | sí | pendiente | Activo |
| neon-animated-pages | sí | pendiente | |
| neon-animatable | `neon-animation/neon-animatable.js` | pendiente | Nombre corregido |
| neon-animation-behavior | `neon-animation/neon-animation-behavior.js` | pendiente | Nombre corregido |
| neon-animatable-behavior | `neon-animation/neon-animatable-behavior.js` | pendiente | Nombre corregido |
| neon-shared-element-animatable-behavior | `neon-animation/neon-shared-element-animatable-behavior.js` | pendiente | Nombre corregido |
| neon-animations | `neon-animation/neon-animations.js` | pendiente | Nombre corregido |

---

## 5. Familia Gold

| Componente | Repo | Decisión preliminar | Nota |
|---|---|---|---|
| gold-email-input | sí | pendiente | |
| gold-phone-input | sí | pendiente | |
| gold-zip-input | sí | pendiente | |
| gold-cc-input | sí, archivado en API | pendiente | Contiene `cc-validator.js` |
| gold-cc-number-input | **no** (404) | POR VERIFICAR | |
| gold-cc-expiration-input | sí | pendiente | |
| gold-cc-cvc-input | sí | pendiente | |

---

## 6. Infraestructura compartida (sección 10.5)

| Elemento | Estado | Resultado |
|---|---|---|
| Tokens de elevación `--shadow-elevation-*` | EXISTENTE / AUDITAR | Verificado. Ver `01-auditoria-tokens-sombras.md` |
| Colores `--paper-*` | EXISTENTE / AUDITAR | Verificado: 210 tokens en `paper-styles/color.js` |
| Tokens de tema `--primary-*`, `--secondary-*`, etc. | EXISTENTE | Verificado en `paper-styles/default-theme.js` |
| `paper-styles` | sí, **archivado** (API) | Base de tokens. Conservar como fuente de valores |

---

## 7. Próximos pasos

Los POR VERIFICAR y el escaneo de código están en [03-verificacion-y-escaneo.md](03-verificacion-y-escaneo.md). Pendiente:

1. Leer el código de cada componente EXISTENTE antes de asignar la decisión definitiva.
2. Decidir con el responsable si `iron-positioning-behavior` y `gold-cc-number-input` se tratan como parte de otros componentes o como elementos nuevos.
3. Consultar en la API el estado de archivado de los componentes marcados *pendiente* (límite de la API sin autenticación).
4. Confirmar la licencia exacta de cada repo utilizado.

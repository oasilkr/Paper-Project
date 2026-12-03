# Polymorph — Documento 03: verificación de pendientes y escaneo de código

Estado: **documento de trabajo**. Fecha: 2026-10-12. Complementa a [02-inventario-componentes.md](02-inventario-componentes.md).

Método: clonación superficial (`--depth 1`) de cada repositorio `PolymerElements/*` del inventario y búsqueda de patrones en el código fuente. Los conteos son **indicadores**, no conclusiones: muestran qué componentes dependen de patrones de Polymer legacy. La decisión final requiere leer cada componente.

---

## 1. Resolución de los elementos POR VERIFICAR

| Elemento | Resultado | Estado actualizado |
|---|---|---|
| `paper-textarea` | No es repo propio. Está en `paper-input/paper-textarea.js` (versión 3.2.1). | EXISTENTE, dentro de `paper-input` |
| `iron-positioning-behavior` | No existe como archivo ni repo. La palabra aparece solo en comentarios de `iron-fit-behavior` e `iron-dropdown`. La funcionalidad (`horizontalAlign` / `verticalAlign`) está en `iron-fit-behavior`. | No existe como elemento independiente. Pendiente de confirmar. |
| `gold-cc-number-input` | No existe repo ni archivo. La entrada de número de tarjeta está dentro de `gold-cc-input`. | No existe como elemento independiente. Pendiente de confirmar. |
| `gold-cc-expiration-input` | Existe: `gold-cc-expiration-input.js`, con `date-input.js` y `date-validator.js`. | EXISTENTE |
| `gold-cc-cvc-input` | Existe: `gold-cc-cvc-input.js`. | EXISTENTE |
| Componentes de Neon (`neon-animatable`, `neon-animation-behavior`, `neon-animatable-behavior`, `neon-shared-element-animatable-behavior`, `neon-animations`) | Existen como archivos en `neon-animation`. | EXISTENTE, dentro de `neon-animation` |
| `iron-validator` | Corresponde a `iron-validator-behavior` (`iron-validatable-behavior.js`). | EXISTENTE, nombre corregido |

---

## 2. Qué significa el escaneo

Todos los repositorios revisados usan la **API legacy `Polymer({...})`**, la forma de Polymer 1/2 que Polymer 3 mantiene por compatibilidad. Esto no es un defecto de los componentes, sino la forma en que fueron escritos: reutilizar su código requiere reescribir la definición de cada componente. Ningún repositorio usa `PolymerElement` ni `LitElement` como clase base.

Dos señales adicionales:

- **`@apply`** aparece en 35 de los 62 repositorios. Es un mecanismo que no existe en CSS nativo y debe traducirse a reglas normales, como se indicó en el documento 01.
- **`custom-style` / `dom-module`** aparece en pocos repositorios (sobre todo `paper-styles`, con 11 archivos). Sus estilos son globales y deben migrarse a `adoptedStyleSheets` o a custom properties definidas en `:root`.

Un valor alto en `@apply` no hace malo al componente; indica cuánto trabajo de traducción de estilos requiere. Por ejemplo, `paper-input` (4 archivos con `@apply`, 2 con `custom-style`) tendrá más trabajo que `paper-checkbox` (1 archivo con `@apply`).

---

## 3. Escaneo por repositorio

- **Polymer({})**: archivos `.js` que usan `Polymer({...})` (API legacy).
- **@apply** y **custom-style / dom-module**: archivos `.js` (sin contar tests ni demos) que usan estas construcciones.
- **Último commit**: año del último commit de la rama principal del clon.

| Repo | `Polymer({})` legacy | Archivos `@apply` | Archivos `custom-style`/`dom-module` | Último commit |
|---|---|---|---|---|
| paper-button | 1 | 1 | 0 | 2021 |
| paper-icon-button | 2 | 2 | 0 | 2019 |
| paper-fab | 1 | 1 | 0 | 2021 |
| paper-card | 1 | 1 | 0 | 2021 |
| paper-checkbox | 1 | 1 | 0 | 2020 |
| paper-radio-button | 1 | 1 | 0 | 2019 |
| paper-radio-group | 1 | 0 | 0 | 2019 |
| paper-toggle-button | 1 | 1 | 0 | 2019 |
| paper-slider | 1 | 1 | 0 | 2021 |
| paper-input | 5 | 4 | 2 | 2021 |
| paper-dropdown-menu | 2 | 2 | 2 | 2021 |
| paper-listbox | 1 | 1 | 0 | 2019 |
| paper-item | 3 | 4 | 2 | 2019 |
| paper-menu | 0 | 0 | 0 | 2017 |
| paper-tabs | 2 | 2 | 1 | 2019 |
| paper-progress | 1 | 1 | 0 | 2019 |
| paper-spinner | 2 | 0 | 1 | 2019 |
| paper-dialog | 1 | 0 | 0 | 2019 |
| paper-toast | 1 | 1 | 0 | 2021 |
| paper-tooltip | 1 | 1 | 0 | 2019 |
| paper-ripple | 1 | 0 | 0 | 2019 |
| paper-toolbar | 1 | 1 | 0 | 2019 |
| paper-header-panel | 1 | 1 | 0 | 2019 |
| paper-drawer-panel | 1 | 1 | 0 | 2019 |
| paper-scroll-header-panel | 0 | 1 | 0 | 2019 |
| paper-material | 1 | 2 | 1 | 2019 |
| iron-ajax | 2 | 0 | 0 | 2023 |
| iron-a11y-keys | 1 | 0 | 0 | 2021 |
| iron-a11y-announcer | 1 | 0 | 0 | 2021 |
| iron-autogrow-textarea | 1 | 1 | 0 | 2021 |
| iron-collapse | 1 | 0 | 0 | 2019 |
| iron-form | 1 | 0 | 0 | 2019 |
| iron-icon | 1 | 1 | 1 | 2019 |
| iron-icons | 0 | 0 | 0 | 2019 |
| iron-image | 1 | 1 | 0 | 2019 |
| iron-input | 1 | 0 | 0 | 2021 |
| iron-list | 1 | 1 | 0 | 2019 |
| iron-location | 2 | 0 | 0 | 2021 |
| iron-media-query | 1 | 0 | 0 | 2019 |
| iron-meta | 1 | 0 | 0 | 2019 |
| iron-pages | 1 | 0 | 0 | 2019 |
| iron-resizable-behavior | 0 | 0 | 0 | 2019 |
| iron-selector | 1 | 0 | 0 | 2019 |
| iron-validator-behavior | 0 | 0 | 0 | 2018 |
| iron-checked-element-behavior | 0 | 0 | 0 | 2019 |
| iron-menu-behavior | 0 | 0 | 0 | 2019 |
| iron-overlay-behavior | 1 | 1 | 0 | 2021 |
| iron-dropdown | 1 | 0 | 0 | 2019 |
| iron-fit-behavior | 0 | 0 | 0 | 2021 |
| iron-scroll-target-behavior | 0 | 0 | 0 | 2019 |
| iron-range-behavior | 0 | 0 | 0 | 2019 |
| neon-animation | 2 | 0 | 0 | 2019 |
| gold-email-input | 0 | 0 | 0 | 2018 |
| gold-phone-input | 1 | 1 | 0 | 2019 |
| gold-zip-input | 2 | 1 | 0 | 2018 |
| gold-cc-input | 1 | 1 | 0 | 2018 |
| gold-cc-expiration-input | 3 | 1 | 0 | 2018 |
| gold-cc-cvc-input | 1 | 1 | 0 | 2018 |
| paper-styles | 0 | 4 | 11 | 2019 |
| paper-dialog-behavior | 0 | 1 | 1 | 2018 |

Los repositorios con 0 en los tres indicadores tienen su lógica en archivos `*-behavior.js` (mixins de comportamiento) que no contienen plantillas.

---

## 4. Estado tras esta verificación

- Los cuatro POR VERIFICAR quedan resueltos: `paper-textarea` y los componentes de Neon existen dentro de sus repos; `gold-cc-expiration-input` y `gold-cc-cvc-input` existen; `iron-positioning-behavior` y `gold-cc-number-input` no existen como elementos independientes.
- **Pendiente de decisión del responsable:** si `iron-positioning-behavior` y `gold-cc-number-input` se tratan como parte de otros componentes o se crean como nuevos elementos con su prefijo de familia (regla 2 de nombrado).
- Las decisiones definitivas (REUTILIZAR, ADAPTAR, MODERNIZAR, REEMPLAZAR, ELIMINAR) siguen pendientes. Requieren leer el código de cada componente, en particular `paper-input`, `paper-dropdown-menu`, `iron-overlay-behavior` y `neon-animation`, que tienen más dependencias.

## 5. Limitaciones

- El escaneo usa búsqueda de texto, no análisis sintáctico. Puede dar falsos positivos (por ejemplo, un comentario que mencione `@apply`).
- Se clonó la rama principal actual; no se revisó el historial de versiones.
- Los datos de archivado (API de GitHub) siguen incompletos por el límite de peticiones sin autenticación.

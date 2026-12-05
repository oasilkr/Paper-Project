# Polymorph — Documento 10: hallazgos de ingeniería inversa

Informes tal como se entregaron en la sesión de trabajo, en orden cronológico. Describen el estado de cada momento: cambios posteriores (teclado, eventos y contorno de foco de `paper-button`) están en el código. El análisis fue lectura del código original; no se ejecutó.

---

## Informe: paper-button (2026-12-03, UTC)

He instalado **Lit 3.3.3** (no estaba en el proyecto) y he creado el primer `paper-button` sobre Lit. Lo entendí así a partir de «Try again»: repetir la última petición. La ingeniería inversa fue lectura del código original, que es JavaScript legible.

### Lo que hay ahora
- [elements/paper-button/paper-button.ts](elements/paper-button/paper-button.ts): el componente, con la misma etiqueta, aspecto y atributos principales (`raised`, `disabled`, `toggles`, `active`, `noink`, `elevation`, `pressed`, `focused`).
- [elements/paper-button/ripple-controller.ts](elements/paper-button/ripple-controller.ts): la onda, con las curvas de `paper-ripple`. Es interna, no un elemento público.
- [Demostración](elements/paper-button/demo/index.html) y [pruebas](elements/paper-button/test/paper-button.test.ts), más [elements/tsconfig.json](elements/tsconfig.json).
- [package.json](package.json): añade `lit` y los scripts `build:elements` y `demo:elements`.
- `.claude/launch.json`, para el servidor de vista previa, y una nota en mi memoria del proyecto.

La demostración está abierta en el panel del navegador. Para arrancarla otra vez, con ese servidor parado:

```bash
npm run demo:elements
```

Después se abre en `http://localhost:8765/elements/paper-button/demo/index.html`.

### Verificación
- **Pruebas en navegador:** 23 de 23 superadas. En la primera ejecución la página se colgó por un fallo de mi prueba, que no registraba el componente. En la segunda pasaron 22, porque el panel no tenía el foco. Con foco real pasan las 23.
- **Teclado y ratón reales:** el clic alterna el botón `toggles`; con Tab aparecen la elevación 3 y la negrita; Espacio y Enter hacen un solo clic cada uno.
- **Suite existente:** 247 pruebas, 235 superadas, 0 fallidas y 12 omitidas.
- **Documentos 05–08, datos `draft-0.8` y validador:** los hashes que comprobé no cambian, y `draft-0.9` sigue sin existir.

### Diferencias con el original (dígame si quiere alguna de vuelta)
- **Mixins `@apply`** (`--paper-button`, `--paper-button-disabled` y los de foco): no son CSS nativo. Se estiliza con `paper-button`, `paper-button[disabled]` y `paper-button:focus-visible`.
- **Variables:** no he creado ninguna nueva. Siguen funcionando `--paper-button-ink-color`, `--paper-material-elevation-1..5` y `--shadow-elevation-*`.
- **Eventos:** solo se emite `change`. No se emiten `active-changed`, `focused-changed`, `disabled-changed` ni el `transitionend` propio, que se confundía con el nativo.
- **Detalles internos:** desaparecen el atributo `animated` y la clase `.keyboard-focus`.
- **Teclado:** se ignoran Enter y Espacio con teclas modificadoras, y los que van a un control enfocable dentro del botón.

### Limitaciones
- Solo se probó en el navegador integrado, no en Firefox ni Safari.
- No lo comparé visualmente lado a lado con el original.
- Las pruebas del componente necesitan navegador y no entran en `npm test`.
- Como en el original, el foco por teclado en un botón plano solo se indica con negrita. Es poco visible y recomiendo añadir un indicador más claro.
- La licencia BSD del código de Polymer sigue por confirmar (Documento 01); dejé la atribución en las cabeceras.
- Mantuve la dependencia `@polymer/paper-button` en `package.json`. Se puede quitar si ya no la quiere como referencia.

---

## Informe: paper-ripple (2026-12-03, UTC)

### Respuesta: el uso era implícito

`paper-button` **nunca importa ni declara `paper-ripple`**. Llega a él a través de un comportamiento heredado, que crea la onda cuando hace falta:

| Paso | Dónde (en `polymerElements/node_modules/@polymer/`) |
|---|---|
| `paper-button` importa `PaperButtonBehavior` | `paper-button/paper-button.js`, línea 14 |
| Ese comportamiento incluye `PaperRippleBehavior` | `paper-behaviors/paper-button-behavior.js`, línea 16 |
| Este importa `paper-ripple.js` | `paper-behaviors/paper-ripple-behavior.js`, línea 12 |
| Crea el elemento con `createElement` y lo añade al shadow root | mismo archivo, líneas 116 y 75 |

La **única referencia explícita** en `paper-button` es de estilo: `paper-ripple { color: var(--paper-button-ink-color) }` (línea 99). Además, su `package.json` no declara `paper-ripple`; la dependencia está en `paper-behaviors`. Lo averigüé leyendo el código, sin ejecutar el original.

### Lo que he hecho
- **Nuevo [paper-ripple](elements/paper-ripple/paper-ripple.ts)** sobre Lit, con `initial-opacity`, `opacity-decay-velocity`, `recenters`, `center`, `hold-down`, `noink`, `animating` y la clase `circle`.
- **`paper-button` ahora lo usa como el original:** lo crea en su shadow root la primera vez que hace falta. Eliminé la onda interna que había escrito antes, para no tener dos.
- **Pruebas y demostración** de `paper-ripple`, y las utilidades de prueba comunes en `elements/test-support/`.

### Uso por separado
```html
<div style="position: relative">
  Contenido
  <paper-ripple></paper-ripple>
</div>
```

### Diferencias con el original
- **Evento:** `transitionend` pasa a llamarse `ripple-end`.
- **Métodos:** no están `animate()` ni `animateRipple()`; `animate` chocaba con el método nativo del navegador. `ripples` es de solo lectura.
- **`target`:** ahora se puede asignar, y con `null` deja de escuchar. `paper-button` lo usa para manejar la onda él mismo.
- **Teclado:** ignora Ctrl, Alt, Cmd y las teclas canceladas, y mantener Espacio crea una sola onda.
- **Momento de creación:** el original también creaba la onda al recibir el foco; aquí se crea en la primera pulsación.

### Verificación
- **Pruebas en navegador:** `paper-ripple` 14 de 14 y `paper-button` 37 de 37. En la primera ejecución fallaron dos de `paper-ripple` por mis expectativas sobre cómo el navegador escribe las medidas.
- **Ratón real:** la onda se elimina y emite `ripple-end`; `hold-down` la mantiene. En el botón rosa se creó un solo `paper-ripple`, con su color.
- **Suite existente:** 247 pruebas, 235 superadas, 0 fallidas y 12 omitidas. Documentos 07 y 08 sin cambios.
- **Brave:** no lo he probado ahí.

Con el servidor en marcha, la demostración nueva se abre así:

```bash
open -a "Brave Browser" http://localhost:8765/elements/paper-ripple/demo/index.html
```

---

## Informe: paper-card (2026-12-03, UTC)

### `paper-card`: análisis (solo lectura)

No he creado ni cambiado nada. Los hallazgos vienen de leer el código; no ejecuté el original.

### Qué es
Un contenedor con sombra, con una cabecera opcional (imagen y título) y el contenido que usted ponga dentro.

```
paper-card
├─ shadow root
│   ├─ .header
│   │   ├─ iron-image      (oculto si no hay image)
│   │   └─ .title-text     (oculto si no hay heading; sobre la imagen si la hay)
│   └─ <slot>
└─ hijos suyos: .card-content, .card-actions
```

### API
| Atributo | Por defecto | Para qué |
|---|---|---|
| `heading` | `''` | Título; también pone `aria-label` |
| `image`, `alt` | `''`, sin valor | Imagen de cabecera y su texto alternativo |
| `preload-image`, `fade-image`, `placeholder-image` | desactivados | Imagen provisional y fundido mientras carga |
| `elevation` | `1` | Sombra de 0 a 5; 1 equivale a 2dp |
| `animated-shadow` | `false` | Pensado para animar la sombra |

No define eventos ni métodos públicos.

### Dependencias
- **Usa explícitamente `iron-image`:** lo importa (línea 14) y lo declara en su plantilla (línea 156).
- **Usa `paper-styles`:** sombras y tema (líneas 15 y 16).
- **No usa `paper-button` ni `paper-ripple`.** El botón solo aparece en el ejemplo de la documentación y en la demostración.

### Aspecto
| Parte | Valores |
|---|---|
| Tarjeta | `inline-block`, esquinas de 2px, fuente Roboto, fondo blanco por defecto |
| Título | relleno de 16px, 24px, peso 400, color `#000` |
| `.card-content` | relleno de 16px |
| `.card-actions` | borde superior de 1px `#e8e8e8`, relleno de 5px y 16px |

Las clases `.card-content` y `.card-actions` solo reciben estilo si son hijos directos de la tarjeta.

### Problemas que encontré
1. **`animated-shadow` no hace nada** en esta versión instalada: refleja el atributo `animated`, pero ninguna de las hojas de estilo que carga `paper-card` lo usa.
2. **`aria-label` se queda desfasado:** si se cambia el atributo `heading` después de crear la tarjeta, la etiqueta conserva el texto anterior (líneas 231–236). Lo deduzco del código.
3. **`aria-label` sin `role`:** la tarjeta no declara ninguno, así que un lector de pantalla puede ignorar la etiqueta.

### Cómo lo haría en Lit

| Asunto | Mi recomendación | Alternativa |
|---|---|---|
| Imagen | `<img>` nativo dentro de la tarjeta, con imagen provisional y fundido | Crear antes `iron-image` como elemento, como en el original |
| 7 mixins `@apply` | `::part(header)`, `::part(title)` e `::part(image)`; `.card-content` y `.card-actions` se estilizan directamente | Perder la personalización de la cabecera |
| Variables | Mantener `--paper-card-background-color`, `--paper-card-header-color` y las de elevación, sin crear ninguna | — |
| `aria-label` | Corregir la actualización y añadir `role="group"` cuando haya título | Copiar el comportamiento original |
| `animated-shadow` | Hacer que anime la sombra de verdad | Omitirlo |

Sobre la imagen: `iron-image` tiene más opciones (`sizing`, `position`, estados de carga) que `paper-card` no usa. Con `paper-ripple` acabamos separando la dependencia en su propio elemento, así que si quiere seguir esa estructura, conviene crear `iron-image` primero.

¿Creo `paper-card` con las recomendaciones, o prefiere hacer antes `iron-image`?

---

## Informe: iron-image y paper-card (creación) (2026-12-03, UTC)

He creado **`iron-image`** y, sobre él, **`paper-card`**, los dos en Lit y con las recomendaciones de la tabla anterior.

### `iron-image` ([código](elements/iron-image/iron-image.ts))
- **Igual que el original:** `src`, `alt`, `crossorigin`, `prevent-load`, `sizing`, `position`, `preload`, `placeholder`, `fade`, `width`, `height`, y los estados `loading`, `loaded` y `error`.
- **Eventos:** `loading-changed`, `loaded-changed` y `error-changed`.
- **Diferencias:** el estado cambia tras el siguiente renderizado, no en el mismo instante en que se asigna `src`. `width` y `height` admiten además medidas como `50%` desde el HTML. El mixin del marcador pasa a `::part(placeholder)`.

### `paper-card` ([código](elements/paper-card/paper-card.ts))

| Asunto | Cómo quedó |
|---|---|
| Imagen | Usa `iron-image`, como el original |
| Estilo de la cabecera | `::part(header)`, `::part(title)` y `::part(image)` en lugar de los mixins |
| Variables | Las mismas; no he creado ninguna |
| `aria-label` | Ahora se actualiza al cambiar `heading`, y la tarjeta recibe `role="group"`. Si pone los suyos, se respetan |
| `animated-shadow` | Ahora sí anima la sombra |

```html
<paper-card heading="Viajes" image="foto.jpg" alt="Puerto">
  <div class="card-content">Contenido</div>
  <div class="card-actions"><paper-button>Explorar</paper-button></div>
</paper-card>
```

Cada elemento se importa por separado: `paper-card` ya carga `iron-image`, pero `paper-button` hay que importarlo aparte.

### Otro cambio
Las sombras de elevación están ahora en [elements/paper-styles](elements/paper-styles/paper-material-styles.ts), compartidas por el botón y la tarjeta, como hacía el original.

### Verificación
- **Pruebas en navegador:** `iron-image` 12 de 12, `paper-card` 12 de 12, `paper-button` 37 de 37 y `paper-ripple` 14 de 14.
- **Demostraciones:** revisadas en el navegador integrado, incluido el fundido. El error 404 de la consola corresponde a un recurso que no existe; la demostración incluye a propósito una imagen inexistente.
- **Suite de tarjetas:** 247 pruebas, 235 superadas, 0 fallidas y 12 omitidas. Documentos 07 y 08 sin cambios.
- **Brave:** no lo he probado ahí.

### Para verlo
La demostración usa las imágenes de la carpeta original de `paper-card`.

```bash
open -a "Brave Browser" http://localhost:8765/elements/paper-card/demo/index.html
```

```bash
open -a "Brave Browser" http://localhost:8765/elements/iron-image/demo/index.html
```

## Informe: paper-input (2026-12-02)

Lectura estática de `@polymer/paper-input` y de sus dependencias `iron-input`, `iron-a11y-announcer`, `iron-form-element-behavior` e `IronControlState`. No se ejecutó el original.

### Elementos creados
| Elemento | Archivo | Uso |
|---|---|---|
| `iron-a11y-announcer` | [código](elements/iron-a11y-announcer/iron-a11y-announcer.ts) | anuncios para lectores de pantalla |
| `iron-input` | [código](elements/iron-input/iron-input.ts) | valor enlazado, filtro de caracteres, validación |
| `paper-input-container` | [código](elements/paper-input/paper-input-container.ts) | etiqueta flotante, subrayado, añadidos |
| `paper-input-error` | [código](elements/paper-input/paper-input-error.ts) | mensaje de error |
| `paper-input-char-counter` | [código](elements/paper-input/paper-input-char-counter.ts) | contador |
| `paper-input` | [código](elements/paper-input/paper-input.ts) | campo completo |

`paper-textarea` no se creó: necesita `iron-autogrow-textarea`.

### Diferencias con el original
- `paper-input` es un elemento asociado a formularios (`ElementInternals`): envía su valor, valida, se reinicia y Enter envía. Sustituye a `iron-form-element-behavior`.
- El foco usa `delegatesFocus`; desaparecen el `tabindex="0"` del host y el apaño de Shift+Tab.
- `validator` es una función u objeto, no un nombre registrado en `iron-meta`.
- Los caracteres no permitidos se filtran con `beforeinput` en lugar de `keypress`. Una inserción de varios caracteres se rechaza entera.
- Los mixins `@apply` se sustituyen por `::part()`. No se crearon variables CSS nuevas.
- El método de los añadidos se llama `updateAddon` (`update` pertenece a Lit).
- `addon-attached` ya no sale del shadow root que lo contiene.
- `aria-describedby` incluye el error solo cuando el campo no es válido; el input recibe `aria-invalid`.
- `invalid` se refleja como atributo en `paper-input`.
- `updateValueAndPreserveCaret` actúa sobre el input real; en el original apunta a `iron-input`.

### Verificación
- Navegador integrado: `iron-input` 8 de 8, `paper-input` 26 de 26.
- Demostración: escritura con teclado, filtro de dígitos, error al salir y envío con Enter.
- Suite de tarjetas: 247 pruebas, 235 superadas, 0 fallidas, 12 omitidas.
- Exportación y empaquetado de prueba en una carpeta temporal: 8 paquetes; nada publicado.

### Limitaciones
- No probado en Brave, Safari ni Firefox, ni con lector de pantalla.
- Los mixins del original para botones internos del input (`-webkit-spinner`, `-webkit-clear`, calendario) no tienen equivalente fiable con `::part()`.

## Informe: iron-autogrow-textarea y paper-textarea (2026-12-02)

Lectura estática de `@polymer/iron-autogrow-textarea` y de `paper-textarea.js`. No se ejecutó el original.

### Elementos creados
- [`iron-autogrow-textarea`](elements/iron-autogrow-textarea/iron-autogrow-textarea.ts): un espejo invisible marca el alto del área de texto.
- [`paper-textarea`](elements/paper-input/paper-textarea.ts): va en el paquete de `paper-input`, como en el original.
- Lo común con `paper-input` pasó a [`paper-input-base.ts`](elements/paper-input/paper-input-base.ts).

### Observado al leer el original (no reproducido en ejecución)
- El `change` del `<textarea>` interno no sale de su shadow root, así que no llegaría a `paper-textarea`.
- `max-rows` solo limita saltos de línea escritos, no líneas que se ajustan al ancho.
- `aria-labelledby` y `aria-describedby` se ponen en el `<textarea>` interno apuntando a identificadores de otro shadow root.

### Diferencias con el original
- `change` se emite hacia fuera.
- `rows` y `max-rows` limitan el alto (unidad `lh`), también con líneas ajustadas.
- El nombre accesible va en `aria-label` y el error en `aria-description`.
- El espejo usa `pre-wrap` y texto plano, sin `innerHTML`; el `<textarea>` no tiene relleno propio.
- `value-changed` no burbujea; `bind-value-changed` sí.
- No se copió el ajuste de margen para iOS anterior a la versión 13.

### Verificación
- Navegador integrado: `iron-autogrow-textarea` 9 de 9, `paper-textarea` 13 de 13, `paper-input` 26 de 26, `iron-input` 8 de 8.
- Demostración: escritura con teclado, ajuste de líneas y límite de cuatro.
- Exportación y empaquetado de prueba en una carpeta temporal: 9 paquetes; nada publicado.

### Limitaciones
- No probado en Safari, Firefox ni Brave, ni con lector de pantalla. `aria-description` y la unidad `lh` requieren navegadores recientes.
- Las pruebas de `paper-textarea` están en `elements/paper-input/test/textarea.html`; el catálogo no la enlaza.

## Informe: paper-item y paper-listbox (2026-12-02)

Lectura estática de `@polymer/paper-item` 3.0.1, `paper-listbox` 3.0.1, `iron-selector`, `iron-menu-behavior` e `iron-behaviors`. No se ejecutó el original.

### ¿Existió `paper-list`?
No se encontró un `paper-list` oficial: `@polymer/paper-list` no está en npm, `PolymerElements/paper-list` no existe y la lista de dependencias de `paper-elements` 0.5 (en `googlearchive/paper-elements`) no lo incluye. Relacionados: `core-list` (0.5), `iron-list` y `paper-listbox`. El `paper-list` de npm es de un tercero y depende de React.

### Elementos creados
- [`paper-item`](elements/paper-item/paper-item.ts), [`paper-icon-item`](elements/paper-item/paper-icon-item.ts), [`paper-item-body`](elements/paper-item/paper-item-body.ts) y [estilos compartidos](elements/paper-item/paper-item-shared-styles.ts).
- [`paper-listbox`](elements/paper-listbox/paper-listbox.ts).
- [`iron-selector`](elements/iron-selector/iron-selector.ts), con la selección en [`iron-selectable.ts`](elements/iron-selector/iron-selectable.ts).
- Bases compartidas: [`iron-menu-behavior`](elements/iron-menu-behavior/iron-menu-behavior.ts) e [`iron-button-state`](elements/iron-behaviors/iron-button-state.ts), sacada de `paper-button`.

### Diferencias con el original
- Enter sobre un control interior de la fila ya no activa la fila.
- En la lista solo un elemento está en el orden de tabulación; el contenedor no tiene `tabindex` ni hace falta el apaño de Shift+Tab.
- Seleccionar por código no roba el foco.
- Se añaden Inicio y Fin.
- La lista ya no detiene la propagación del clic ni de las teclas que no usa.
- Una lista `disabled` tampoco admite selección.
- `selectedValues` hay que reemplazarlo; modificar la lista no se detecta.
- La activación usa `click` en lugar del gesto `tap`.
- El fondo de `.paper-item` usa `--primary-background-color` en vez de blanco fijo.

### Verificación
- Navegador integrado: `paper-button` 37 de 37, `paper-item` 10 de 10, `paper-listbox` 13 de 13, `iron-selector` 9 de 9.
- Demostración con teclado: flechas, Enter, Espacio, Tab y Shift+Tab.
- Suite de tarjetas: 247 pruebas, 235 superadas, 0 fallidas, 12 omitidas.
- Exportación y empaquetado de prueba en una carpeta temporal: 14 paquetes; nada publicado.

### Limitaciones
- No probado en Brave, Safari ni Firefox, ni con lector de pantalla.
- En esta Mac solo está instalada `Roboto-Bold`: todo el texto con Roboto se ve en negrita y la fila seleccionada no se distingue, aunque su peso calculado es 700 frente a 400.
- No se crearon `iron-menubar-behavior` ni `iron-list`.

## paper-icon-button, iron-icon e iron-meta (2026-12-03)

Originales leídos (no ejecutados): `@polymer/paper-icon-button` 3.0.2, `@polymer/iron-icon` 3.0.1, `@polymer/iron-meta` 3.0.1 y `PaperInkyFocusBehavior` / `PaperRippleBehavior`.

### Cómo funcionan los originales
- `paper-icon-button`: botón de 40px con relleno de 8px que contiene un `iron-icon` (`icon` o `src`). La onda se crea al necesitarse, centrada y circular, y queda fija mientras hay foco por teclado. `alt` rellena `aria-label`.
- `paper-icon-button-light`: envoltorio de 24px alrededor de un `<button>` propio.
- `iron-icon`: busca un conjunto en `IronMeta` (tipo `iconset`) y le pide `applyIcon`; si aún no está, espera `iron-iconset-added` en `window`. Si hay `icon`, gana a `src`, aunque su documentación dice lo contrario.
- `iron-meta`: registro global tipo → clave → valor.

### Observaciones sobre los originales (lectura estática)
- La opacidad 0.6 de la onda de `paper-icon-button-light` se declara en el shadow root, pero la onda se inserta en el `<button>`, en el DOM claro: con shadow DOM nativo no debería aplicarse.
- Quitar `alt` dejaría un `aria-label` con texto sin sentido.
- En `iron-icon`, pasar a un conjunto desconocido deja puesto el icono anterior.
- En `iron-meta`, cambiar la `key` de un elemento que solo lee copiaría el valor leído a la clave nueva.

### Elementos creados
- [`paper-icon-button`](elements/paper-icon-button/paper-icon-button.ts) y [`paper-icon-button-light`](elements/paper-icon-button/paper-icon-button-light.ts).
- [`iron-icon`](elements/iron-icon/iron-icon.ts) e [`iron-meta`](elements/iron-meta/iron-meta.ts).

### Diferencias con el original
- Los cuatro puntos de arriba están corregidos; la onda de la versión ligera vive en su shadow root.
- La versión ligera admite un botón añadido después, y su onda de foco solo aparece con foco por teclado.
- `noink` no quita la onda de foco (en la versión ligera original sí, porque usaba la acción de interfaz).
- La imagen de `iron-icon` lleva `alt` vacío.
- Los mixins se sustituyen por CSS normal y las partes `icon` y `ripple`.

### Pendiente
- No hay conjunto de iconos: faltan `iron-iconset-svg` e `iron-icons`, cuyos originales no están instalados. Las demostraciones registran un conjunto propio.

### Verificación
- Navegador integrado: `iron-meta` 7 de 7, `iron-icon` 7 de 7, `paper-icon-button` 18 de 18.
- Demostración con teclado: Tab deja la onda en el botón y Enter lo activa.
- Exportación y empaquetado de prueba: 17 paquetes; nada publicado. Hubo que corregir en `scripts/export_paper.py` las rutas de pruebas que importan de otra colección.
- No probado en Brave, Safari ni Firefox, ni con lector de pantalla.

### Añadidos del mismo día en las listas
- `paper-item` y `paper-icon-item`: cursor de mano y atributo `elevation` (0-5, apagado por defecto). Ninguno está en el original.
- Navegador integrado: `paper-item` 17 de 17, `paper-listbox` 14 de 14.

## iron-iconset-svg e iron-icons (2026-12-03)

Originales leídos: `@polymer/iron-iconset-svg` 3.0.1 e `@polymer/iron-icons` 3.0.1.

### Cómo funcionan los originales
- `iron-iconset-svg`: elemento oculto que se registra en `IronMeta` con su `name`; cada hijo con `id` es un icono, que se clona en un `<svg>` propio. Opcionalmente refleja en RTL los marcados con `mirror-in-rtl`.
- `iron-icons`: once módulos que insertan en `<head>` un conjunto cada uno; 960 iconos.

### Observaciones sobre los originales
- Los conjuntos quedan en el documento, así que los `id` de los iconos (`menu`, `search`, `filter`, `home`…) chocan con los de la página. Se comprobó en nuestra primera versión, que hacía lo mismo: `getElementById('filter')` devolvía un icono en lugar del buscador de la demostración.
- La dirección RTL se mide una sola vez por conjunto (lectura estática).

### Elementos creados
- [`iron-iconset-svg`](elements/iron-iconset-svg/iron-iconset-svg.ts).
- [`iron-icons`](elements/iron-icons/iron-icons.ts) y diez conjuntos más, generados por [`scripts/generate_icons.py`](scripts/generate_icons.py). El generador solo admite `g`, `path` y `circle`; se comprobó que los datos de los once son idénticos a los del paquete instalado.

### Diferencias con el original
- Los conjuntos de `iron-icons` viven en un shadow root: sus `id` no entran en la página.
- La dirección RTL se mide en cada elemento.
- Un icono añadido a un conjunto después del primer uso también se encuentra.
- Cambiar `name` retira el registro anterior.

### Licencia
- El paquete `@polymer/iron-icons` se declara BSD-3-Clause; los datos están copiados sin cambios y [NOTICE.md](NOTICE.md) lo indica.

### Verificación
- Navegador integrado: `iron-iconset-svg` 10 de 10, `iron-icons` 5 de 5 (los 960 iconos se dibujan y tienen forma), `iron-icon` 7 de 7.
- Demostraciones revisadas, con el buscador funcionando.
- Exportación y empaquetado de prueba en una carpeta temporal: 19 paquetes; nada publicado.
- No probado en Brave, Safari ni Firefox.

## Icono y acciones en las filas de lista (2026-12-03)

Pedido por el usuario; no está en los originales de Polymer.

### Uso
- `slot="item-icon"`: icono o avatar al inicio. Si es un control (`paper-button`, `paper-icon-button`, botón, enlace, casilla o algo que los envuelva) es además la primera acción.
- `slot="item-action"`: uno o varios controles al final.

### Comportamiento
- Lo que ocurre en una acción no pulsa ni activa la fila, no la selecciona en la lista y no inicia ondas puestas en la fila. El evento `click` sigue burbujeando.
- Una acción deshabilitada no recibe el puntero, así que el clic caía en la fila y la seleccionaba. Se detectó en la demostración y se corrigió: cuentan como acción la zona del final y, si su control está deshabilitado, la columna del inicio.
- Teclado: flechas laterales en el orden visible (inicio, fila, final; invertido en RTL), Escape vuelve a la fila. Solo las acciones de la fila tabulable entran en la tabulación; con Tab se recorren la fila y después sus acciones.
- La búsqueda al escribir ignora el texto del icono y de las acciones.
- La columna del inicio mide 56px; con un botón crece si no cabe, y entonces el texto de esa fila no queda alineado con el de las demás.

### Archivos
- Nuevo [`iron-behaviors/row-action.ts`](elements/iron-behaviors/row-action.ts).
- Cambios en `iron-button-state`, `iron-selectable`, `iron-menu-behavior`, `paper-ripple`, `paper-item`, `paper-icon-item`, `paper-item-base`, estilos compartidos, demostraciones, pruebas y `scripts/export_paper.py` (tabla de dependencias).

### Limitaciones
- ARIA desaconseja controles interactivos dentro de `role="option"`: un lector de pantalla puede no exponerlos. No se probó con lector de pantalla.

### Verificación
- Navegador integrado: `paper-item` 29 de 29, `paper-listbox` 25 de 25, `paper-button` 37 de 37, `paper-icon-button` 18 de 18, `paper-ripple` 14 de 14, `iron-selector` 9 de 9. Las de foco requieren hacer clic en la página.
- Demostración probada con clics y teclado reales.
- Exportación y empaquetado de prueba en una carpeta temporal: 19 paquetes; nada publicado.
- No probado en Brave, Safari ni Firefox.

### Separación automática de las filas elevadas (2026-12-03)

A petición del usuario, una fila con `elevation` de 1 a 5 lleva `margin: 8px 12px`; las planas quedan unidas. Sustituye a la separación que antes ponía la página. Se cambia con `paper-item[elevation] { margin: ... }`; un reinicio de estilos de la página (`* { margin: 0 }`) también la anula.

- Navegador integrado: `paper-item` 31 de 31, `paper-listbox` 25 de 25. Demostración revisada.

## Deslizar y cerrar filas (2026-12-03)

Pedido por el usuario; no está en los originales de Polymer.

### Uso
- `swipe` en `paper-item` o `paper-icon-item`: las acciones (control en `item-icon` y `item-action`) quedan escondidas; arrastrar a la derecha descubre la del inicio y a la izquierda las del final (invertido en RTL).
- `dismissible`: arrastrar más de la mitad del ancho cierra la fila; también Supr o Retroceso. Son independientes y se pueden combinar.
- Eventos `paper-item-dismiss` (cancelable, `detail.direction`) y `paper-item-dismissed`. La fila se oculta (`dismissed`), no se quita del documento; `dismissed = false` la devuelve.

### Comportamiento
- Mouse y dedo (eventos de puntero). Menos de 8px es un clic; en vertical se desplaza la página; desde un botón o un campo de texto no se arrastra.
- Una sola fila abierta; se cierra con Escape o con un clic en ella o fuera.
- El foco en una acción escondida la descubre. La lista salta las filas cerradas y el foco pasa a la siguiente.

### Limitaciones
- Al deslizar, el contenido se mueve con la tarjeta: parte del texto sale de la vista.
- En estas filas no se puede seleccionar texto arrastrando.
- Cerrar la fila seleccionada no cambia `selected` de la lista; si la página quita filas del documento, los índices cambian.
- El gesto no se probó con una pantalla táctil real ni con lector de pantalla.

### Archivos
- Nuevo [`paper-item/paper-item-swipe.ts`](elements/paper-item/paper-item-swipe.ts) y pruebas en [`paper-item/test/swipe.test.ts`](elements/paper-item/test/swipe.test.ts).
- Cambios en `paper-item-base`, estilos compartidos, `row-action`, `iron-menu-behavior`, demostración y pruebas de `paper-listbox`.

### Verificación
- Navegador integrado: deslizar y cerrar 24 de 24, `paper-item` 31 de 31, `paper-listbox` 28 de 28, `paper-button` 37 de 37, `paper-icon-button` 18 de 18, `paper-ripple` 14 de 14, `iron-selector` 9 de 9.
- Demostración probada con arrastres, clics y teclado reales del mouse y el teclado.
- Exportación y empaquetado de prueba en una carpeta temporal: 19 paquetes; nada publicado.
- No probado en Brave, Safari ni Firefox.

## Icono de estado en paper-icon-button (2026-12-03)

A petición del usuario, `paper-icon-button` admite `active-icon` (no está en el original): se muestra mientras el botón está `active`. Sustituye a un script que cambiaba el icono en las demostraciones. El color lo sigue poniendo la página con `paper-icon-button[active]`.

- Navegador integrado: `paper-icon-button` 20 de 20. Demostraciones de `paper-icon-button`, `paper-item` y `paper-listbox` revisadas.

## Botón de cerrar nativo en las filas (2026-12-03)

A petición del usuario, una acción de fila con el atributo `dismiss` cierra su fila al pulsarla (no está en los originales). Sustituye a un script de la demostración de `paper-listbox`.

- Uso: `<paper-icon-button slot="item-action" icon="close" alt="cerrar" dismiss></paper-icon-button>`. Vale con o sin `dismissible`, al inicio o al final y en un botón envuelto.
- Mismos eventos y mismo `dismissed` que al deslizar; `preventDefault()` en el clic o en `paper-item-dismiss` conserva la fila. No actúa con el botón o la fila deshabilitados.
- Una fila sin `swipe` ni `dismissible` no desplaza el contenido: solo se pliega. «Deshacer» sigue siendo de la página.
- Navegador integrado: deslizar y cerrar 30 de 30, `paper-listbox` 29 de 29, `paper-item` 31 de 31. En la demostración, clic real y teclado (flecha hasta el botón y Enter): el foco pasa a la fila siguiente y `selected` no cambia. Plegado de una fila plana medido a mitad de la animación.
- Sin probar en Brave, Safari, Firefox ni con lector de pantalla. Sin exportar a `Paper`.

## paper-toast, iron-overlay-behavior e iron-fit-behavior (2026-12-03)

Originales: `@polymer/paper-toast` 3.0.1, `iron-overlay-behavior` 3.0.3 e `iron-fit-behavior` (leídos del código en `polymerElements/`). A petición del usuario, la barra «Deshacer» de la demostración de `paper-listbox` pasa a ser un `paper-toast`.

### Lo creado
- [`iron-fit-behavior`](elements/iron-fit-behavior/iron-fit-behavior.ts): centrar, limitar y colocar respecto de otro elemento.
- [`iron-overlay-behavior`](elements/iron-overlay-behavior/iron-overlay-behavior.ts): abrir, cerrar, cancelar, pila con `z-index`, fondo, foco, bloqueo de desplazamiento.
- [`paper-toast`](elements/paper-toast/paper-toast.ts): mismo aspecto, atributos, clases y propiedades CSS que el original.

### Diferencias con el original
- `show()` sobre un aviso ya abierto vuelve a anunciarlo y reinicia el plazo.
- Sin transición CSS, el aviso termina de abrirse y cerrarse igual.
- `iron-resizable-behavior` e `iron-a11y-keys-behavior` no se portan: se usan `resize`, un observador del contenido y `keydown`.
- El clic fuera se detecta con `click` en lugar del gesto `tap`.
- Quedan fuera los apaños para IE, ShadyDOM y las propiedades obsoletas (`visible`), y `expandSizingTargetForScrollbars`.

### Verificación (navegador integrado)
- `iron-fit-behavior` 9 de 9, `iron-overlay-behavior` 10 de 10, `paper-toast` 14 de 14. Un clic en la página mientras corren las de superposición cuenta como clic fuera y puede hacer fallar una.
- Demostración de `paper-listbox`: cerrar con el ✕, aviso, «Deshacer» con clic real y cierre solo a los 6 s.
- Exportación y empaquetado de prueba en una carpeta temporal; nada subido ni publicado.
- Sin probar en Brave, Safari, Firefox, pantalla táctil ni lector de pantalla.

## Ingeniería inversa de paper-menu-button y paper-dropdown-menu (2026-12-03)

Originales leídos en `polymerElements/node_modules/@polymer/`: `paper-menu-button` 3.1.0 y `paper-dropdown-menu` 3.2.0 (BSD-3-Clause). Análisis solo estático: no se ejecutaron. Todavía no se ha creado ningún componente.

### Composición (leído en el código)
- `paper-dropdown-menu` = `paper-menu-button` + disparador con `paper-ripple` y un `paper-input` de solo lectura (`input-role="button"`, `aria-haspopup="listbox"`) con el icono `arrow-drop-down` en `suffix`.
- `paper-menu-button` = disparador (`slot="dropdown-trigger"`) + `iron-dropdown` con el contenido (`slot="dropdown-content"`).
- `iron-dropdown` = `IronOverlayBehavior` + animaciones de `neon-animation`; `scroll-action` es `lock`, o `refit` con `allow-outside-scroll`.

### Comportamiento
- `paper-menu-button`: clic en el disparador alterna; `iron-select` del contenido cierra salvo `ignore-select`; `iron-activate` cierra con `close-on-activate`; la cancelación causada por el disparador se anula. Eventos `paper-dropdown-open` y `paper-dropdown-close`. Alineación por omisión `left`/`top`; devuelve el foco al cerrar.
- Animaciones: abrir, fundido 200 ms más ancho 150 ms y alto 275 ms desde la mitad, con retardo de 100 ms y `cubic-bezier(.3,.95,.5,1)`; cerrar, fundido 150 ms, ancho 50 ms (retardo 100 ms) y alto 200 ms `ease-in` con `translateY(-20px)`.
- `paper-dropdown-menu`: `iron-select`/`iron-deselect` fijan `selectedItem`; el texto es `label` del elemento o su `textContent`; `value` copia ese texto. Flechas arriba y abajo abren, Escape cierra. Alineación `right`/`top`; desplazamiento vertical 8, o -4 con `no-label-float`. `required` sin valor es inválido.

### Peculiaridades del original
- `vertical-offset="0"` se ignora: `_computeMenuVerticalOffset` comprueba `if (opt_verticalOffset)`.
- Fijar `value` a mano no cambia `selectedItemLabel` ni la selección.
- El texto mostrado usa todo el `textContent`: en filas de dos líneas incluye la segunda.
- Una lista múltiple dentro de `paper-menu-button` se cierra con la primera marca si no se pone `ignore-select`.
- `aria-expanded` se pone en el contenido, no en el disparador.

### Dependencias
| Dependencia | Situación en `Paper` |
|---|---|
| `iron-overlay-behavior`, `iron-fit-behavior`, `paper-input`, `paper-ripple`, `iron-icon`, `iron-iconset-svg`, `iron-behaviors`, `paper-styles` | Ya existen |
| `iron-dropdown` | Falta |
| `neon-animation` | Falta; el menú usa un fundido y cuatro animaciones propias |
| `iron-form-element-behavior`, `iron-validatable-behavior` | Falta; `paper-input` ya resuelve formularios con `ElementInternals` |
| `iron-a11y-keys-behavior`, `iron-resizable-behavior` | No se portan (como antes): `keydown` y `resize` |
| `paper-behaviors` | Solo lo usa `paper-dropdown-menu-light` |

Ajuste necesario en lo ya hecho: `_applyFocus` es privado en [`iron-overlay-behavior`](elements/iron-overlay-behavior/iron-overlay-behavior.ts) e `iron-dropdown` lo sustituye para enfocar su contenido.

## Implementación de neon-animation y los menús (2026-12-03)

Creados `neon-animation`, `iron-dropdown`, `paper-menu-button`, `paper-behaviors`, `paper-dropdown-menu` (con `paper-dropdown-menu-light` en la misma carpeta) y el controlador `iron-behaviors/iron-control-state.ts`.

### Diferencias con los originales
- `neon-animation`: las 18 animaciones están en la raíz de la carpeta (el original usa `animations/`; el exportador solo admite carpetas planas). Usa Web Animations del navegador, sin `web-animations-js`. `GroupEffect` no existe de forma nativa: `cascaded-animation` devuelve una lista de efectos. El ejecutor es una clase auxiliar (`NeonAnimationRunner`), no un comportamiento. Sin `iron-resizable-behavior`.
- `iron-dropdown`: deshabilitado, cancela la apertura en una microtarea. No se porta `iron-dropdown-scroll-manager.js`, alias obsoleto del gestor de `iron-overlay-behavior`.
- `paper-menu-button`: `aria-haspopup` y `aria-expanded` van en el disparador (si tiene `role` o admite foco), no en el elemento. `opened-changed` no burbujea.
- `paper-dropdown-menu`: `vertical-offset="0"` se respeta; `aria-expanded` va en el campo, no en el menú; formularios con `ElementInternals`; `reset` vuelve a la selección inicial.
- Se mantienen del original: asignar `value` no cambia la selección; el texto es `label` o todo el `textContent`; una lista múltiple en `paper-menu-button` necesita `ignore-select`.
- `paper-behaviors`: la lógica de `iron-checked-element-behavior` queda dentro de `paper-checked-element-behavior.ts` (herencia simple), sin elemento propio. `paper-button` no se ha reescrito sobre `PaperButtonBehavior`.
- Los mixins `@apply` desaparecen. Se conservan `--paper-menu-button-dropdown-background`, `--paper-dropdown-menu-color`, `--paper-dropdown-menu-focus-color`, `--paper-dropdown-menu-disabled-opacity` y `--paper-dropdown-error-color`.

### Cambios en lo ya hecho
- `iron-overlay-behavior`: `_applyFocus` pasa a protegido.
- `iron-fit-behavior`: añadido `expandSizingTargetForScrollbars`, que faltaba en el porte anterior.
- `iron-behaviors/iron-button-state.ts`: `role` y `tabindex` se ponen en `_applyHostAttributes()`, sustituible.

### Verificación
- 390 de 390 pruebas en 27 páginas, en esta carpeta y en una exportación de ensayo (27 paquetes generados, ninguno publicado; 42 enlaces de la portada sin fallos). Después se endureció la prueba de barras de `iron-fit-behavior` y esa página volvió a dar 10 de 10.
- `npm test`: 235 aprobadas, 0 fallidas, 12 omitidas.
- Solo en el navegador integrado (Chromium). Sin probar en Brave, Safari, Firefox, pantalla táctil ni lector de pantalla.

## paper-button dentro de formularios (2026-12-03)

A petición del usuario, Enviar y Restaurar de las demostraciones usan `paper-button`.

- Nuevo atributo `type` (`submit` o `reset`) en [`paper-button`](elements/paper-button/paper-button.ts); `form="id"` para un formulario que no lo contiene; `preventDefault()` en el clic lo evita.
- Es un añadido propio: no se ha verificado si el original tiene equivalente.
- El elemento no participa en el formulario: usa `requestSubmit()` sin botón, así que su `name` y `value` no se envían.
- Cambiadas las demostraciones de `paper-dropdown-menu`, `paper-behaviors`, `neon-animation` e `iron-dropdown`. Después, también a petición suya, pasan a elementos propios los botones de las demostraciones de `iron-overlay-behavior`, `iron-a11y-announcer`, `paper-ripple` e `iron-image`, y las dos listas de `iron-fit-behavior` (`paper-dropdown-menu`). En la de `paper-ripple` el contador de `ripple-end` ignora la onda interna del botón. También el campo de búsqueda de `iron-icons` pasa a `paper-input`. `paper-icon-button-light` e `iron-input` necesitan sus controles nativos.

## paper-checkbox (2026-12-03)

Creado [`paper-checkbox`](elements/paper-checkbox/paper-checkbox.ts) sobre `PaperCheckedElementBehavior`, a partir de `@polymer/paper-checkbox` (leído su `paper-checkbox.js` y su demostración).

### Diferencias con el original
- El tamaño de la onda sin `--paper-checkbox-ink-size` se calcula en CSS (8/3 del tamaño); el original lo calcula en JavaScript y lo redondea a la paridad del tamaño.
- La onda se centra igual en ambos sentidos de escritura, sin regla propia para derecha a izquierda.
- Los mixins `--paper-checkbox-label` y `--paper-checkbox-label-checked` pasan a `::part(label)`; también hay partes `checkbox` y `checkmark`.
- Colores con valor de reserva propio, sin importar `default-theme`.
- Formularios con `ElementInternals`.
- `paper-styles/typography.ts` exporta ahora `paperFontCommonBase`.

### Límites
- Dentro de un `<fieldset disabled>` no respondió al clic ni tomó el foco en el navegador integrado, pero no se ve atenuada.
- Como en el original, la marca roja de obligatoria sigue tras marcarla hasta que se vuelve a validar o se restaura el formulario.

### Demostraciones
La de `paper-behaviors` sustituye su casilla de ejemplo por `paper-checkbox`, y la de `iron-fit-behavior`, sus dos casillas nativas.

## paper-badge (2026-12-03)

Creado [`paper-badge`](elements/paper-badge/paper-badge.ts) a partir de `@polymer/paper-badge` 3.x (leídos `paper-badge.js`, su demostración e `iron-resizable-behavior.js`). El usuario decidió no portar `iron-resizable-behavior`.

### Dependencias
`iron-icon` (propio), `paper-styles` (tipografía; `--accent-color` con reserva `#ff4081`), `iron-flex-layout` (CSS normal) e `iron-resizable-behavior` (sustituido por `ResizeObserver` y el evento `resize` de la ventana).

### Diferencias con el original
- Se recoloca sola al cambiar el tamaño del elemento ancla, de la insignia o de la caja que la contiene. No hay `notifyResize()` ni `iron-resize`.
- La esquina de destino es la misma, pero las coordenadas se calculan midiendo desde `0,0`, de modo que también valen con cajas con borde, desplazadas o sin posicionar. Los márgenes del host siguen desplazándola.
- El mixin `--paper-badge` pasa a `::part(badge)`; el texto es la parte `label`.
- Sin `label` no se pone `aria-label`.

### Límites
- Si el ancla solo cambia de sitio hay que llamar a `updatePosition()`.
- Un ancla en línea (`display: inline`) no informa de sus cambios de tamaño (comportamiento de `ResizeObserver`; no probado aquí).
- Como en el original, admite el foco (`tabindex="0"`) y no lo muestra.

## paper-progress e iron-range-behavior (2026-12-03)

Creados [`paper-progress`](elements/paper-progress/paper-progress.ts) e [`iron-range-behavior`](elements/iron-range-behavior/iron-range-behavior.ts) a partir de los originales 3.x (leídos `paper-progress.js`, su demostración e `iron-range-behavior.js`).

### Diferencias con los originales
- `iron-range-behavior` es una clase base (`IronRangeElement`) y dos funciones, `calcStep` y `clampValue`, reutilizables.
- Los valores se ajustan al conectar el elemento y después en cada cambio, para que el orden de los atributos no recorte antes de tiempo.
- Un intervalo vacío (`max` no mayor que `min`) da `ratio` 0.
- Un valor inicial que no es número parte de 0, recortado al intervalo.
- El mixin `--paper-progress-container` pasa a `::part(container)`; también hay partes `primary` y `secondary`.
- `iron-flex-layout` pasa a CSS normal; los colores de `paper-styles`, a valores de reserva.

### Porcentaje y texto libre (añadidos propios)
A petición del usuario, tras preguntar si convenía un porcentaje o un tiempo restante.
- `show-percentage` muestra a la derecha el porcentaje de `ratio`, formateado según `lang`; no llega a 100 hasta completarse y no aparece con `indeterminate`.
- El contenido del elemento se escribe debajo de la barra. El tiempo restante no se calcula: lo escribe la página.
- Como el contenido de una barra de progreso no se lee, se copia a `aria-valuetext`, salvo que la página ponga el suyo. No probado con lector de pantalla.
- `#progressContainer` recorta ahora la animación indeterminada. Sin estos añadidos la barra mide lo mismo que antes.

### Color índigo y efectos por atributo (añadidos propios)
- `paper-progress` usa índigo por omisión (`--paper-indigo-500`, #3f51b5; secundaria `--paper-indigo-100`, #c5cae9) en lugar del verde del original. Las variables `--paper-progress-*` siguen igual.
- `neon-animation/neon-effects.ts`: efectos con nombre (`fade`, `scale`, `slide-down`, `slide-up`, `slide-left`, `slide-right`; además `none`), sin script ni importaciones, con el atributo `animation` en `iron-dropdown`, `paper-menu-button`, `paper-dropdown-menu(-light)` y `neon-animated-pages`.
- En los desplegables `animation` tiene preferencia sobre `openAnimationConfig`/`closeAnimationConfig`; en las páginas, `entry-animation`/`exit-animation` tienen preferencia sobre `animation`.
- `cascaded`, `hero`, `ripple` y `transform` quedan fuera: necesitan datos de la página.

## paper-spinner y paper-spinner-lite
Origen: `@polymer/paper-spinner` 3.x (`paper-spinner-behavior.js`, `paper-spinner-styles.js`, leídos en el código). Depende solo de Polymer y de los colores de `paper-styles`, aquí como valores de respaldo.
- Mismos atributos (`active`, `alt`), variables y animaciones; se quitaron los prefijos `-webkit-` y un selector `.gap-patch` sin uso. Parte `container` añadida.
- Diferencias: lleva `role="progressbar"`; el nombre `loading` se escribe en `aria-label` (el original no lo escribía si no se daba `alt`); cambiar `alt` ya no quita `aria-hidden` a un indicador inactivo.
- Fallo propio corregido tras avisarlo el usuario: la plantilla original usa `strip-whitespace`; sin él, el blanco entre las dos mitades del círculo desplazaba la derecha (4 px en un indicador de 84 px) y el arco salía partido. Ahora las capas usan `display: flex`, con una prueba de geometría.
- Comparado en Chromium, lado a lado y con las animaciones detenidas en el mismo instante, con el original de `polymerElements/`. No probado con lector de pantalla.

### seconds y for en los indicadores (añadidos propios)
A petición del usuario («en una variable seconds», «hazlo nativo»).
- `seconds` detiene el indicador solo y emite `paper-spinner-done`; la cuenta se reinicia en cada activación y espera mientras el elemento está fuera de la página.
- `for="id"` lo activa al pulsar ese elemento, en su mismo árbol; se ignora un disparador deshabilitado o un clic con `preventDefault`. La demo ya no usa script para ello.

### Variedades de indicador (añadido propio)
A petición del usuario, que adjuntó la imagen de un aro tenue con un tramo dorado.
- Atributo `variant` en `paper-spinner` y `paper-spinner-lite`: `ring` (el de la imagen), `dual`, `comet`, `dots`, `bounce`, `bars`. En `paper-spinner` alternan los cuatro colores. En `paper-spinner-variants.ts`, sin código del original.
- `comet` usa `conic-gradient` y `mask`. Probado solo en Chromium.

## paper-tabs, paper-tab e IronMenubarElement (2026-12-03)
Origen: `@polymer/paper-tabs` 3.x (`paper-tab.js`, `paper-tabs.js`, `paper-tabs-icons.js`) y `IronMenubarBehavior` de `@polymer/iron-menu-behavior`, leídos en el código.

### Dependencias
`iron-menu-behavior` (con la base nueva `iron-menubar-behavior.ts`), `paper-behaviors`, `paper-icon-button`, `iron-iconset-svg` (vía `iron-icons/define-iconset.js`, solo las dos flechas) y `paper-styles`. `iron-resizable-behavior` no se porta: se usa `ResizeObserver`. `iron-menu-behavior.ts` se reorganizó (`_moveByKey` protegido) para que la barra horizontal cambie las teclas.

### Diferencias con el original
- Barra y onda en índigo (`--paper-tabs-selection-bar-color`, `--paper-tab-ink`); en el original, amarillo `a100`.
- `for="id"` (añadido propio): copia `selected` en otro elemento, en un solo sentido.
- `link`: el enlace llena y centra sin estilos de página, y recibe `tabindex="-1"` si no trae uno.
- Una pestaña deshabilitada se atenúa (0,38) y no recibe el puntero.
- Arrastre y botones de desplazamiento con eventos de puntero; los botones van fuera de la tabulación y ocultos a lectores de pantalla.
- Los `@apply` se sustituyen por partes `container`, `content`, `selection-bar` (pestañas) y `content` (pestaña).

### Verificación y límites
- Comparado en Chromium con el original, lado a lado y con la misma tipografía: posiciones y anchos coinciden (1 px de diferencia como máximo) y la barra pasa por los mismos puntos en las fases de estirar y encoger.
- La demostración del original carga Roboto desde Google Fonts; aquí no se descarga ninguna fuente.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## paper-tooltip (2026-12-03)
Origen: `@polymer/paper-tooltip` 3.x (`paper-tooltip.js`), leído en el código. Depende solo de Polymer y de `paper-styles`.

### Diferencias con el original
- Posición: se mide el origen real colocando el elemento en (0, 0). El original resta el rectángulo de `offsetParent`, que se desvía cuando es un `body` estático con margen (inferido de la fórmula; no reproducido en el original).
- Ancho `max-content` con tope de 320 px, para que un rótulo cerca del borde derecho no se estreche en una columna.
- `fit-to-visible-bounds` pasa al lado contrario si ahí cabe y después acota a la ventana.
- `slide-down` entra con las variables de entrada (`--paper-tooltip-delay-in`, `-duration-in`); el original usaba las de salida.
- Una animación inexistente o anulada ya no deja el rótulo a medias, y el `animationend` del contenido se ignora.
- `animation="fade|scale|slide-down|none"` (añadido propio) en lugar de dar dos nombres de clase.
- No se portan `marginTop` ni `animationConfig`, marcados como obsoletos en el original.
- Los `@apply` `--paper-tooltip` y `--paper-tooltip-animation` se sustituyen por la parte `tooltip`.

### Verificación y límites
- Comparado en Chromium con el original, lado a lado y con la misma tipografía: posiciones y tamaños coinciden (1 px de diferencia como máximo) y los fundidos y el crecimiento dan los mismos valores en los instantes muestreados.
- Como el original, no enlaza el destino con `aria-describedby` ni se cierra con Escape.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## paper-toolbar (2026-12-03)
Origen: `@polymer/paper-toolbar` 3.x (`paper-toolbar.js`), leído en el código; marcado como obsoleto en favor de `app-layout`. Depende de Polymer, `paper-styles` e `iron-flex-layout` (aquí, CSS).

### Hallazgo
- El original quita el margen del título que sigue a un botón con `::slotted(paper-icon-button + .title)`. `::slotted` solo admite un selector compuesto, así que con Shadow DOM nativo la regla no se aplica: en Chromium el título quedó a 136 px del borde tras el botón de menú. Aquí se marca el título con `data-after-icon-button` y queda a 80 px.

### Diferencias con el original
- Mismas clases (`tall`, `medium-tall`, `animate`, `title`, `fit`), huecos y atributos `justify`, `middle-justify`, `bottom-justify`.
- Los `id` de los títulos se numeran en lugar de sortearse; `aria-labelledby` se retira si desaparecen y no pisa un `aria-label` o `aria-labelledby` propio.
- `menu` también se reconoce como `icons:menu`.
- Sin aviso de obsolescencia en consola. Los `@apply` se sustituyen por las partes `bar`, `top-bar`, `middle-bar`, `bottom-bar`; el título se estiliza desde la página.

### Verificación y límites
- Comparado en Chromium con el original a 640 y 360 px de ancho, con la misma tipografía: las posiciones y tamaños medidos coinciden salvo el título que sigue a un botón.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.


## paper-radio-button y paper-radio-group (2026-12-03)
Origen: `@polymer/paper-radio-button` y `@polymer/paper-radio-group` 3.x, leídos en el código y ejecutados en Chromium junto a la versión Lit. El grupo se apoya en `IronMenubarBehavior`; el botón, en `PaperCheckedElementBehavior`.

### Hallazgos (observados en el original)
- Pulsar el botón ya elegido de un grupo lo desmarca y el grupo lo vuelve a marcar: se emiten `change` y dos `iron-change` aunque nada cambie.
- Pulsar un botón deshabilitado emite `change`.
- En derecha a izquierda la regla `:dir(rtl)` no se aplica: la separación de 10 px queda del lado equivocado y la etiqueta toca el círculo.
- Un botón que ya nace marcado muestra al recibir el foco la onda con el color de «sin marcar», porque la onda se crea después y no recibe `checked`.
- Inicio y Fin no cambiaron la selección.

### Diferencias con el original
- Pulsar el elegido no emite nada; pulsar un deshabilitado, tampoco. Para ello `IronButtonState` ganó el gancho `_canToggle()`.
- En un grupo, `change` se comporta como en los botones de opción nativos (a petición del usuario): lo emite el botón cuando el usuario cambia la selección con clic, flechas, Inicio, Fin o Espacio, con `selected` ya puesto; no por código ni al restaurar. En el original las flechas no lo emiten y con el clic llega antes de actualizarse `selected`. El botón ya no se marca solo dentro del grupo; `IronSelectableElement` ganó `_activateItem()`.
- Cancelar `iron-activate` en un clic deja todo como estaba. La primera versión Lit dejaba dos botones marcados y emitía `change` (visto en las pruebas antes de corregirlo).
- RTL separa la etiqueta hacia el lado correcto; la onda toma el color según el estado desde el principio.
- Un grupo `disabled` no cambia, no recibe el puntero, se atenúa y sale de la tabulación.
- Sin `selected`, el grupo adopta el botón que traiga `checked`; nunca quedan dos marcados, tampoco al añadir botones.
- Al restaurar un formulario vuelve la selección inicial del grupo.
- Inicio y Fin eligen los extremos. Las flechas nunca quitan la selección, aunque haya `allow-empty-selection`.
- El tamaño de la onda sin `--paper-radio-button-ink-size` se calcula en CSS (3 veces el tamaño), sin el ajuste de paridad del original.
- Los `@apply` se sustituyen por las partes `radio` y `label`.

### Verificación y límites
- Comparado en Chromium con la misma tipografía: posiciones, tamaños y colores en reposo coinciden salvo la etiqueta en RTL; la onda de foco tiene el mismo tamaño y centro; arriba, abajo, izquierda y derecha eligen igual.
- En un formulario cada botón envía su propio `name` (valor `on`), como el original; el grupo no envía un campo único.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## paper-dialog, paper-dialog-behavior y paper-dialog-scrollable (2026-12-03)
Origen: `@polymer/paper-dialog`, `paper-dialog-behavior` y `paper-dialog-scrollable` 3.x, leídos en el código y ejecutados en Chromium junto a la versión Lit. Se apoyan en `IronOverlayBehavior` y `neon-animation`, ya portados; `iron-flex-layout` pasa a CSS.

### Hallazgos (observados en el original)
- `closingReason.confirmed` se arrastra: tras confirmar, volver a abrir y cancelar con un clic fuera da `{canceled: true, confirmed: true}`.
- Las animaciones no se reproducen en un navegador actual sin el polyfill `web-animations-js`: usan `document.timeline.play`, que no existe; el diálogo abre sin animar y se avisa «Couldnt play» (leído en `neon-animation-runner-behavior.js`; observado que abre sin animaciones).
- `paper-dialog-scrollable` abre sin la línea inferior aunque haya más contenido; aparece al desplazar. Mide antes de que el diálogo sea visible.
- `dialogElement` asignado después de insertar el elemento no tiene efecto hasta reinsertarlo (leído en el código; no ejecutado).

### Diferencias con el original
- La respuesta anterior se borra al abrir.
- Un elemento `disabled` con `dialog-dismiss` o `dialog-confirm` no cierra.
- Las líneas de `paper-dialog-scrollable` se revisan al hacerse visible y al cambiar el contenido (`ResizeObserver` y `MutationObserver` en lugar de `iron-resizable-behavior`); `dialogElement` vale en cualquier momento; al quitarlo, el diálogo recupera su `sizingTarget`.
- Añadidos propios: `for="id …"` abre el diálogo al pulsar esos elementos y, con alineación, lo coloca junto al pulsado; `animation="fade|scale|slide-down|slide-up|slide-left|slide-right|none"`.
- Los `@apply` se sustituyen por estilos de la página sobre el anfitrión y el `h2`, y la parte `scrollable`.

### Verificación y límites
- Comparado en Chromium con el original, misma tipografía: posiciones, tamaños, estilos, foco y fondo coinciden en diálogos sencillo, modal, con colores, solo título, alineado y con desplazamiento, salvo la línea inferior. En una esquina fijada por CSS el `max-width` calculado difiere (`iron-fit-behavior`), sin cambiar el tamaño.
- Las animaciones `scale-up` y `fade-out` dan los mismos valores en los instantes muestreados, supliendo en la página del original la función del polyfill.
- El original no pone `aria-modal` ni enlaza el título. La versión Lit sí (a petición del usuario): `aria-modal="true"` con `modal`, y `aria-labelledby` hacia el primer encabezado hijo directo (se prefiere el `h2`), sin pisar `aria-modal`, `aria-label` ni `aria-labelledby` de la página. Comprobado en el DOM; no con lector de pantalla.

### Contenido dentro del diálogo (probado en Chromium)
- Funcionan `paper-tabs` (la barra queda alineada ya en la primera apertura), `neon-animated-pages`, `paper-listbox`, `paper-item`, `paper-icon-item` con acción, `iron-icon`, `paper-icon-button`, `paper-tooltip`, `paper-menu-button` (Escape cierra solo el menú) y `paper-toolbar`. En modal, Tab da la vuelta dentro del diálogo.
- Abierto, el diálogo se recoloca cuando cambia de tamaño, también si solo cambia por CSS (añadido a petición del usuario, con `ResizeObserver` en `PaperDialogBehavior`; los cambios durante la animación de entrada se corrigen al terminar). Antes solo lo hacía al añadir o quitar nodos o texto y podía salirse de la ventana. No afecta a menús, avisos ni etiquetas flotantes.
- Como antes y como el original, un `max-height` puesto desde una clase con el diálogo ya abierto no tiene efecto hasta recolocarlo: manda el estilo en línea del ajuste.

### Integración nativa de pestañas, páginas y barra (revisada a petición del usuario)
Fallo visto por el usuario: al cambiar de pestaña las páginas se deslizaban por fuera del diálogo. Las comprobaciones anteriores solo miraron el estado final; la demo dependía además de alto fijo, `class="no-padding"`, estilos en cada página y `selected` repetido.
- `neon-animated-pages`: las páginas comparten una celda de cuadrícula. Sin alto puesto por la página, el contenedor mide como la más alta (el original se queda en 0); con alto, la llenan. Las no elegidas siguen ocupando sitio con `visibility: hidden`, `opacity: 0` y sin puntero (el original usa `display: none`). Con `animation`, el contenedor recorta (`overflow: clip`) solo mientras dura el cambio; con `entry-animation`, `exit-animation` o `animationConfig` no, como el original. La página puede imponer otro `overflow` o alto.
- Diálogo: `paper-tabs` y `paper-toolbar` hijos directos van de lado a lado, la barra primera queda pegada arriba (en el original ambos llevan 24 px de margen) y su `.title` da nombre al diálogo si no hay encabezado.
- `paper-tabs for` basta para elegir la página: no hace falta `selected` en las páginas.
- Contenido largo: envolver las páginas en `paper-dialog-scrollable`. Como el alto es el de la página más alta, las cortas dejan hueco desplazable.
- Quitado `overflow: hidden` de las demos de `paper-tabs` y `paper-toolbar`.
- Enlace accesible (a petición del usuario): con `paper-tabs for` hacia `neon-animated-pages`, cada pestaña recibe `aria-controls` y su página `role="tabpanel"` y `aria-labelledby`, según el valor de `selected` (también con `attr-for-selected`), sin pisar atributos propios; se rehace al añadir o quitar pestañas o páginas y se deshace al quitar `for` (los `id` generados se quedan). No se añade `tabindex` a las páginas. Comprobado en el DOM y los papeles en el árbol de la página; los nombres calculados no se comprobaron.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## paper-toggle-button (2026-12-04)

### Hallazgos (observados en el original)
- El anfitrión acaba en `display: flex` (`--layout-horizontal` pisa el `inline-block`): ocupa toda la fila y un clic en el espacio vacío a la derecha lo cambia (observado).
- Al terminar un arrastre llega además un `click` nativo a los escuchas de la página, sin volver a cambiarlo (observado).
- Durante el arrastre el botón llega a la mitad de la pista (18 px) y encendido descansa en 16 px; `change` se emite en cada cruce de la mitad (leído en el código).
- La separación de la etiqueta usa `padding-left`, también de derecha a izquierda (leído en el código).

### Diferencias con el original
- Ocupa solo su contenido (`width: fit-content`); los interruptores siguen apilándose.
- Cursor de mano; `padding-inline-start` en la etiqueta; sin contenido no reserva esa separación.
- El arrastre empieza con 5 px en horizontal: un movimiento solo vertical sigue siendo un clic.
- Los `@apply` se sustituyen por las partes `bar`, `button`, `ink` y `label`.
- Se mantiene `role="button"` con `aria-pressed`, como el original.

### Verificación y límites
- Comparado en Chromium con el original, lado a lado: posiciones, colores, opacidades y desplazamiento coinciden en apagado, encendido, deshabilitado, no válido y con variables propias; arrastre con puntero real y Tab y Espacio, con el mismo resultado.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## paper-dropdown-menu-multi (2026-12-04)

Elemento propio, pedido por el usuario con dos imágenes como guía de disposición, no de estilo. No hay original.

### Diseño
- Mismo marcado que `paper-dropdown-menu`; el menú pone `multi` en la lista y el atributo `checkbox` en cada fila, y los retira si se cambia de lista.
- La casilla es nueva en `paper-item` / `paper-icon-item` (`checkbox`): solo dibujo, oculto al lector, que sigue a la clase `iron-selected`; usa las variables de `paper-checkbox`.
- El menú se abre debajo del campo, mide al menos lo mismo y sigue abierto; cierra con Escape, Tab, clic fuera o en el campo.
- `value` une los textos elegidos en el orden de la lista. Con `name`, el formulario recibe una entrada por elegido, como `<select multiple>`.
- Emite `change` cuando marca o desmarca el usuario; `paper-dropdown-menu` no emite `change`.
- `outlined`: campo propio con `fieldset` y `legend` (el hueco no depende del color de fondo); el texto queda a la altura de la variante subrayada.
- En la base de la familia se abrieron ganchos (`_onChoice`, `_showChoice`, `_staysOpen`, `_opensBelow`, `_defaultOffset`, `_formEntry`, `_readSelection`, `_restoreSelection`) sin cambiar el comportamiento de los otros dos menús.

### Fallo propio corregido antes de entregar
- `outlined` sin leyenda (sin `label` o con `no-label-float`) dejaba el borde 9 px por encima del campo. Visto en navegador; prueba que fallaba antes del arreglo.

### Límites
- `selected` de la lista no se usa: la selección inicial va en `selected-values`.
- La restauración de formulario del navegador se probó llamando al método, no navegando.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## Compatibilidad entre piezas (2026-12-04)

A petición del usuario, que fijó como regla que todas las piezas calcen entre sí solo con el marcado. No está en los originales. Los fallos se encontraron en Chromium anidando las piezas entre sí.

### Mecanismo
- [`composition.ts`](elements/iron-behaviors/composition.ts): marcas estáticas (`keepsOwnFocus`, `keepsOwnChoices`, `choosesForItself`, `isPopup`) que dicen qué es de cada pieza cuando se anidan, acompañantes (`paper-tooltip`, `paper-badge`) y superposiciones que no cuentan como contenido (`paper-dialog`, `paper-toast`, `iron-dropdown`).
- [`helper-slot.ts`](elements/iron-behaviors/helper-slot.ts): ranura sin alto para que un rótulo o una insignia puestos dentro de una pieza que no mostraba su contenido se vean.

### Fallos propios corregidos
- Un desplegable en una fila de lista: las dos listas se disputaban el `tabindex` en un bucle que congelaba la pestaña.
- Las teclas de un menú o un diálogo abierto desde una fila movían la lista; lo elegido en una pieza anidada cerraba el menú o cambiaba el valor del desplegable.
- Soltar el puntero fuera de un control (un interruptor arrastrado) seleccionaba la fila; seleccionar texto en un diálogo y soltar fuera lo cerraba.
- Un rótulo o una insignia dentro de un botón de icono, un campo, un desplegable, un menú, una espera, un icono, una imagen o una barra no se veían; en el interruptor lo hacían crecer (38 a 46 px); el grupo de opciones les ponía relleno; la lista los contaba como elementos; el texto del elegido los incluía («Rojoayuda»).
- Un clic en un diálogo declarado dentro de una fila seleccionaba la fila y le quitaba el foco.
- Un diálogo dentro de otro heredaba el relleno del contenido del de fuera.
- En un diálogo, las filas de lista y los botones de opción no empezaban donde el título y el menú múltiple no medía lo que el campo.
- En una barra, casillas, opciones, interruptores, campos, desplegables, esperas y pestañas se perdían sobre el fondo índigo.
- En una línea de texto, botones, esperas e interruptores no quedaban centrados con las casillas y las opciones.

### Comportamientos del original que se cambian (leídos en su código)
- Al cerrarse un diálogo abierto desde otro, el foco quedaba en `body`; ahora vuelve al de debajo, donde estaba.
- Un aviso (`paper-toast`) encima impedía cerrar un diálogo pulsando fuera y se quedaba con el foco y el Tab de un diálogo modal. Ahora es pasivo (`passive`) para ambas cosas; Escape sigue cerrando primero el aviso.

### Reglas que resultan
- Los elementos ocultos (`hidden`) de un menú o una lista se saltan con el teclado.
- Un rótulo, una insignia, un diálogo, un aviso o un `iron-dropdown` puestos entre los hijos no son elementos de la lista (salvo que `selectable` los pida), ni cambian los márgenes de un diálogo ni el alto de una pestaña o una página.
- En una barra, los controles toman su color de texto; el progreso y el indicador de las pestañas, el de acento. Una regla de la página gana.

### Verificación y límites
- Pruebas en [`compat/test`](elements/compat/test/compat.test.ts): 42, que montan las combinaciones solo con marcado. Las dos del aviso fallan si se anula el arreglo en la compilación.
- Con ratón y teclado reales: rótulo de un botón de icono dentro de una fila, diálogo declarado en una fila, Escape en diálogos anidados y aviso sobre un diálogo modal.
- No se han probado todas las parejas posibles, ni Safari, Firefox, pantalla táctil o lector de pantalla.

## paper-slider y paper-slider-range (2026-12-04)

Original: `@polymer/paper-slider` 3.x, leído en su código y observado en Chromium. [`paper-slider`](elements/paper-slider/paper-slider.ts) lo reconstruye; [`paper-slider-range`](elements/paper-slider/paper-slider-range.ts), el deslizador doble, no existe en Polymer y se añade a petición del usuario. Lo común está en [`paper-slider-shared.ts`](elements/paper-slider/paper-slider-shared.ts).

### Observado en el original
- Anfitrión de 200×32 (editable 200×56, con el campo encogido a unos 34px).
- Pulsar la barra emite `change` dos veces; arrastrarla, una al pulsar y otra al soltar. Flecha derecha en el máximo emite `change` sin cambio. Enter emite `click`.
- Con `dir="rtl"` heredado no se voltea, pero las teclas sí se invierten. Con `dir="rtl"` propio, el número del globo sale en espejo.
- Escribir en el campo emite `change` dos veces (se escapa el del campo); escribir 400 estando ya en 255 deja el campo en 400.
- Con `snaps` sin `max-markers` queda un punto suelto al inicio.

### Diferencias deliberadas
- Color índigo, como el resto de la colección; con las variables puestas al azul original, coincide en la comparación lado a lado.
- `change` solo cuando el usuario cambia el valor, y una vez (como un `input` de tipo `range`).
- De derecha a izquierda se voltea también heredado, y el número del globo se lee.
- Halo fijo en vez de onda: mientras se pulsa o se arrastra y con el foco de teclado; `focus-halo` lo deja con cualquier foco y `noink` lo quita (pedido por el usuario). El globo (`pin`) es opcional en todas las variantes.
- Número del globo con altura de línea fija: dentro de una fila de lista bajaba.
- El campo editable no encoge y se ensancha según las cifras: antes de arreglarlo, «200» se leía «20». El anfitrión editable mide 216px para que la barra mida lo mismo.
- Las teclas del deslizador no burbujean. La posición se calcula sobre todo el recorrido. Eventos de puntero. `::part()` en vez de mixins.

### Compatibilidad
- Marca `keepsOwnDrag`: arrastrar un deslizador o un interruptor no desliza una fila `swipe` o `dismissible`.
- En una fila de lista, los dos se alcanzan con las flechas laterales y Escape vuelve a la fila.
- En una barra toman su color de texto; el globo, el de acento, porque sobresale de la barra.
- En un diálogo ocupan el ancho y la bola del mínimo queda bajo el título.
- Los desplegables y la zona desplazable de un diálogo recortan: reservan sitio con `--paper-slider-pin-room` (y los desplegables, `--paper-slider-vertical-room`).

### Verificación y límites
- Pruebas en [`paper-slider/test`](elements/paper-slider/test/paper-slider.test.ts) (dos páginas) y en [`compat/test`](elements/compat/test/compat.test.ts).
- Con ratón y teclado reales en la demo: barra, menú desplegable, diálogo (soltando fuera) y filas de lista.
- El arrastre táctil se ha probado con eventos de puntero sintéticos, no en una pantalla táctil. No probado en Safari, Firefox ni con lector de pantalla.
- Como en el original, el anfitrión con `role="slider"` contiene el campo editable.
- Fuera de un desplegable o de una zona desplazable, el globo sobresale por encima y se superpone a lo que haya, como en el original.

## iron-resizable-behavior (2026-12-04)

Original: `@polymer/iron-resizable-behavior` 3.x. Sustituye la decisión anterior de no portarlo: el usuario lo pidió. [`iron-resizable-behavior`](elements/iron-resizable-behavior/iron-resizable-behavior.ts) ofrece la mezcla `IronResizableMixin` y la base `IronResizableElement`.

### Diferencias con el original
- Añadido propio: cada elemento observa su propia caja (`ResizeObserver`), así que se entera al cambiar de tamaño o pasar a verse sin que nadie llame a `notifyResize()`. Al ocultarse no avisa. Un elemento en línea no se mide.
- El primer aviso llega después de dibujarse.
- `neon-animated-pages` pasa a usarlo: avisa solo a la página elegida, también después de cambiar de página.
- `paper-menu-button` gana `refit()`, para recolocar el desplegable cuando su contenido cambia de tamaño.

### Verificación y límites
- Pruebas en [`iron-resizable-behavior/test`](elements/iron-resizable-behavior/test/iron-resizable-behavior.test.ts). En la demostración, con ratón real: el deslizador del ancho y la esquina que se arrastra.
- Dentro de un pliegue que se abre pueden llegar dos avisos (al aparecer y al terminar); al cerrarse, uno sin tamaño.
- No probado en Safari, Firefox ni pantalla táctil.

## iron-collapse (2026-12-04)

Original: `@polymer/iron-collapse` 3.x, leído en su código y su demostración. [`iron-collapse`](elements/iron-collapse/iron-collapse.ts).

### Diferencias con el original
- Añadido propio: `trigger="id"` lo alterna sin escribir JavaScript y pone `aria-controls` y `aria-expanded`.
- Termina al momento si no hay caja que animar, si la duración es cero o con movimiento reducido: en esos casos no llegaría `transitionend`.
- Usa `iron-resizable-behavior`; mientras se anima no avisa en cada cuadro.
- `--iron-collapse-transition-duration` (300ms).

### Compatibilidad
- En un diálogo, un pliegue cerrado u otro hijo `hidden` ya no cuenta como primero o último del contenido: antes, lo anterior quedaba pegado al borde de abajo ([estilos del diálogo](elements/paper-dialog-behavior/paper-dialog-shared-styles.ts)). Al abrirlo, el diálogo crece lo que mide el contenido más sus 20px de separación y se vuelve a centrar.

### Verificación y límites
- Pruebas en [`iron-collapse/test`](elements/iron-collapse/test/iron-collapse.test.ts) y en [`compat/test`](elements/compat/test/compat.test.ts) (desplegable y diálogo).
- Dentro de un diálogo, los 20px de separación aparecen de golpe al empezar a abrirse y desaparecen al terminar de cerrarse.
- Con `horizontal` conviene un ancho fijo dentro para que el texto no se recoloque.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## iron-swipeable-container (2026-12-04)

Original: `@polymer/iron-swipeable-container` 3.x, leído en su código y su demostración. [`iron-swipeable-container`](elements/iron-swipeable-container/iron-swipeable-container.ts).

### Diferencias deliberadas
- Pedido por el usuario: solo se desliza lo que lleva `dismissible`, hijo directo o más adentro; en el original se deslizan todos los hijos. Así una lista metida dentro no se mueve, y sus filas hacen lo que cada una pida.
- Observado por el usuario: una fila no debe depender de su padre; con el contenedor más estrecho que la lista, su recorte la cortaba. La fila `dismissible` se mueve ahora por dentro (`swipeSurface`) y se recorta ella (`overflow-x: clip`), igual que una `swipe`; el contenedor solo recorta (`swiping`) lo que mueve entero, como una tarjeta o un bloque.
- Salto observado por el usuario al descartar la última fila de la demo de `paper-listbox` hacia la derecha (reproducido): la fila ensanchaba la página de 641 a 1335 px, la barra horizontal quitaba 15 px de alto, y al ocultarse el hueco desaparecía de golpe (56 px al final de la página). Ahora el contenedor recorta a los lados mientras algo se mueve (`swiping`) y cierra el hueco en 160 ms.
- Pedido por el usuario: la transparencia es progresiva desde el primer píxel: 0,5 a la mitad del ancho y 0 al recorrerlo (`opacity-rate` pasa de 0,2 a 0; el original, leído en el código, reparte el desvanecido en `width-ratio` anchos y a la mitad sigue en 0,9). En `paper-item dismissible` desaparece el salto a 0,45 al pasar la distancia de cierre; con `swipe`, la fila sigue entera mientras descubre sus acciones.
- Pedido por el usuario: `swipe-style="curve"` pasa a ser el atributo `swipe-style-curve`. El original solo tiene dos salidas: horizontal, de serie, y curva (cualquier otro valor de `swipeStyle`; leído en el código).
- Pedido por el usuario: lo que se desliza (`swipe` o `dismissible`) muestra la mano abierta (`grab`) y cerrada mientras se agarra. Las filas lo ponen en sus estilos; el contenedor, en el `style` de lo demás, respetando el que ya traiga. Los campos de dentro conservan su cursor y el puntero queda retenido durante el arrastre.
- Pedido por el usuario: un `paper-item dismissible` dentro lo desliza el contenedor (en curva si lleva `swipe-style-curve`) y emite `iron-swipe`; la fila emite antes `paper-item-dismiss`, que puede cancelarse, y después `paper-item-dismissed`. La fila no se quita: queda oculta con `dismissed`, porque al quitarla la selección por índice de la lista saltaba a la siguiente (observado). Supr, su botón `dismiss` y `dismiss()` siguen el mismo camino. Con `swipe`, que descubre acciones, la fila se desliza sola. Con el contenedor deshabilitado, sus filas no se arrastran.
- Eventos de puntero en lugar de los gestos de Polymer; con el dedo, el desplazamiento vertical sigue siendo de la página; soltar tras arrastrar no pulsa.
- No se arrastra desde un deslizador, un interruptor, un campo de texto, una fila `swipe` o `dismissible` ni una superposición declarada dentro. Marca `keepsOwnDrag`.
- Añadidos propios: `swipeAway(elemento, sentido)` y el atributo `dismiss` en un control de dentro, para descartar con teclado.

### Fallo propio corregido antes de entregar
- El botón `dismiss` de un `paper-item` sin `swipe` ni `dismissible` lo atendían la fila y el contenedor a la vez: al devolver la fila a la página seguía invisible. Ahora lo atiende solo el contenedor (marca `discardsChildren`); si la fila se desliza o está más adentro, solo la fila.

### Verificación y límites
- Pruebas en [`iron-swipeable-container/test`](elements/iron-swipeable-container/test/iron-swipeable-container.test.ts) y en [`compat/test`](elements/compat/test/compat.test.ts).
- En la demostración, con ratón real: descartar arrastrando, «Deshacer», arrastrar el deslizador de una tarjeta y el botón «Descartar».
- El arrastre táctil no se ha probado en una pantalla táctil. No probado en Safari, Firefox ni lector de pantalla.
- Como en el original, el hijo descartado se quita de la página: la aplicación decide si lo devuelve.

## paper-swatch-picker (2026-12-04)

Original: `@polymer/paper-swatch-picker` 3.x, leído en su código y observado en el navegador: un botón que despliega una cuadrícula de 190 colores Material, en 18 tonos y grises. El rediseño, con tres vistas y paletas propias, lo pidió el usuario con imágenes de referencia, manteniendo el estilo Paper. [`paper-swatch-picker`](elements/paper-swatch-picker/paper-swatch-picker.ts).

### Se conserva del original
- `color`, `color-list`, `column-count`, `horizontal-align`, `vertical-align`, `icon`, `noink`, el evento `color-picker-selected` y `--paper-swatch-picker-color-size`.

### Añadidos y diferencias
- Vistas `grid`, `list` (grupos plegables con `iron-collapse`, con barra de desplazamiento a la vista y alto ajustable) y `custom` (rueda y deslizadores R, G, B, V y A).
- Fijo en la página con `inline`; título opcional con `heading`; `palette-name` para el nombre de la paleta de serie («Colores»); `name` para formularios.
- Paletas propias guardadas en `localStorage` (`storage-key`), compartidas entre los selectores y las pestañas del navegador.
- Cuadros sin redondear (`--paper-swatch-picker-color-radius`); teclado en dos direcciones.
- Elegir una muestra cierra el desplegable, como el original; `keep-open` lo deja abierto para copiar el código al momento. La demostración «Desde un botón» lo lleva (pedido por el usuario el 2026-12-04).
- «Valores del color», al pie, despliega con `paper-expansion-panel` el color en HEX (con botón para copiarlo), RGB, CMYK, HSV y HSL, en campos `paper-input` de solo lectura (pedido con imagen de referencia; el aspecto es el de Paper). El panel conserva su tamaño: los colores ceden el alto y se desplazan, con el elegido a la vista. Con muy pocos colores, el panel crece lo necesario para dejarles al menos 96px o lo que ocupen. `no-values` lo quita. Sus avisos no salen del selector.
- Si la API del portapapeles falta o está denegada (observado en el navegador integrado de la aplicación), copia con la orden `copy` del documento.
- Los eventos de sus piezas internas no salen del panel.
- Usa `iron-resizable-behavior` para recolocar el desplegable.

### Fallo propio corregido antes de entregar
- Llevaba la marca `keepsOwnFocus` y, en una fila de lista, las flechas laterales no llegaban al selector.

### Verificación y límites
- Pruebas en [`paper-swatch-picker/test`](elements/paper-swatch-picker/test/paper-swatch-picker.test.ts) y en [`compat/test`](elements/compat/test/compat.test.ts).
- Con ratón y teclado reales en la demostración: desplegable, vista de lista y su asidero, rueda y deslizadores, guardar un color, gestionar paletas, barra, fila y diálogo.
- Las paletas viven solo en el navegador donde se crearon; sin almacenamiento disponible no se conservan.
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## Behaviors de validación, desplazamiento e idiomas (2026-12-04)

Originales: `iron-validatable-behavior` (paquete local, leído en el código), `iron-validator-behavior`, `iron-scroll-target-behavior` y `app-localize-behavior` (código leído en la rama `master` de GitHub). No se ejecutaron.

### Lo creado
- [`iron-validatable-behavior`](elements/iron-validatable-behavior/iron-validatable-behavior.ts): `IronValidatableMixin` (`invalid`, `validator`, `validate()`, `aria-invalid`, `invalid-changed`).
- [`iron-validator-behavior`](elements/iron-validator-behavior/iron-validator-behavior.ts): `IronValidatorMixin`, que registra un elemento en `iron-meta` con su etiqueta.
- [`iron-scroll-target-behavior`](elements/iron-scroll-target-behavior/iron-scroll-target-behavior.ts): `IronScrollTargetMixin`.
- [`app-localize-behavior`](elements/app-localize-behavior/app-localize-behavior.ts): `AppLocalizeMixin`; familia nueva `app-`, con su nombre original.

### Componentes que ahora los usan
- `iron-input`, `iron-autogrow-textarea`, `paper-input`, `paper-textarea`, los tres `paper-dropdown-menu`, `paper-checkbox`, `paper-radio-button` y `paper-toggle-button` usan el de validación; todos aceptan `validator` por nombre.
- `paper-dialog-scrollable` usa el de desplazamiento; con ello `scroll()` sobre el elemento desplaza su zona.

### Fallo corregido
- La casilla, el botón de opción y el interruptor ponían `invalid` sin `aria-invalid`. El menú ligero tampoco lo ponía en su control.

### Diferencias con los originales
- Validación: `validator` admite además función u objeto. En las casillas y los menús se aplica después de `required` (el original lo ignoraba); recibe lo que iría al formulario (`null` en una casilla sin marcar; lista de textos en el menú múltiple). Un nombre sin registrar sigue dando por válido.
- En `paper-input` y los menús, `aria-invalid` va en el control interior y no en el elemento.
- Desplazamiento: `scroll()` deja como está lo que no se indica (el original lo ponía a 0) y admite `behavior`.
- Idiomas: sin `iron-ajax` ni format.js. Carga con `fetch`; los mensajes ICU se resuelven con `Intl` (`message-format.ts`): `number`, `date`, `time`, `plural`, `selectordinal`, `select`, `offset`, `#` y formatos propios. No hay «skeletons» (`::`). Una variable sin valor queda a la vista y un mensaje mal escrito se muestra tal cual, en lugar de lanzar un error. Con `merge` se combinan los textos de cada idioma. Un fallo de carga no se guarda en caché.

### No portados
- `iron-a11y-keys-behavior` e `iron-form-element-behavior`: los sustituyen `keydown` y `ElementInternals`.

### Verificación y límites
- Pruebas en navegador: 895 de 895, en 52 páginas.
- Demostraciones de los cuatro, abiertas y usadas en el panel del navegador.
- Exportación y empaquetado probados en una carpeta temporal (50 paquetes), sin publicar.
- No se comprobó con lector de pantalla, ni en Safari o Firefox.
- En JavaScript sin decoradores, las propiedades de estas mezclas se inician en el constructor: un campo de clase las taparía.

## iron-swipeable-container: tarjetas cortadas al deslizar (2026-12-04)

- Observado por el usuario en la demostración y reproducido: el recorte del contenedor, añadido para evitar el salto, cortaba la tarjeta arrastrada en su borde y quitaba las sombras laterales a las que estaban quietas.
- Probado en el navegador integrado (Chrome 156): `overflow: clip` con `overflow-clip-margin` vuelve a ensanchar la página.
- Ahora el contenedor no recorta. Mientras algo entero se mueve, se pone `overflow-x: hidden` a la caja con desplazamiento que lo contenga, o a la página, y se le devuelve su valor. Si esa caja ya tenía barra horizontal, no se toca.
- Al salir, lo descartado termina invisible aunque `width-ratio` y `opacity-rate` no basten para desvanecerlo.

## iron-swipeable-container: la curva dentro de una lista (2026-12-04)

- Observado por el usuario y reproducido: con `swipe-style-curve`, una fila de `paper-listbox` se veía como texto suelto sobre el título y la fila vecina, cortado en los bordes; arrastrada a la izquierda desaparecía del todo.
- Causa: la fila se recorta a sí misma a los lados y lo que se mueve (`swipeSurface`) no tenía fondo.
- Mientras va en curva, el contenedor le pone `lifted`: la fila deja de recortarse y sale entera, con fondo, sombra y por encima de las demás. En horizontal no cambia.
- La caja con desplazamiento (o la página) se sujeta a los lados igual que con una tarjeta.
- Una lista con altura fija y desplazamiento propio sigue recortando lo que sale por sus bordes.

## paper-expansion-panel y paper-accordion (2026-12-04)

PolymerElements no tiene panel de expansión (revisados los 109 repositorios de la organización). A petición del usuario se crea tomando de `mat-expansion-panel` de Angular Material **solo el funcionamiento**; el aspecto sale de los elementos propios (superficie como `paper-card`, texto con `paper-item-body`, `paper-ripple`, `iron-icons`, `iron-collapse`). [`paper-expansion-panel`](elements/paper-expansion-panel/paper-expansion-panel.ts), [`paper-accordion`](elements/paper-expansion-panel/paper-accordion.ts).

### Funcionamiento tomado
- Abrir y cerrar desde la cabecera, `disabled`, quitar la flecha o ponerla al inicio, acciones al pie, contenido diferido, acordeón de uno o varios, abrir y cerrar todos, teclado entre cabeceras, devolución del foco al cerrar.

### Diferencias
- `opened` en lugar de `expanded`; `<template lazy>` en lugar de `ng-template`.
- `slot="item-icon"` e `item-action` en la cabecera, como en las filas: sus controles no abren el panel.
- `panel-close`, `panel-next` y `panel-previous`: lo que en el original se escribe en el componente.
- No se copian los modos de presentación (`displayMode`) ni las alturas de cabecera.

### Fallos propios corregidos antes de entregar
- Un `panel-close` de un panel interior cerraba también el exterior.
- En un diálogo con zona desplazable se recortaba la sombra de arriba y de abajo (visto por el usuario): los paneles con sombra reservan 8px.

### Límites
- Pensado para ir suelto o en `paper-accordion`, no como elemento de una `paper-listbox`.
- Pruebas en [`paper-expansion-panel/test`](elements/paper-expansion-panel/test/paper-expansion-panel.test.ts) y en [`compat/test`](elements/compat/test/compat.test.ts).
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

## paper-calendar, paper-date-picker y paper-date-picker-range (2026-12-04)

PolymerElements no tiene selector de fecha. A petición del usuario se crean tomando de `mat-datepicker` y `mat-date-range-picker` de Angular Material **solo el funcionamiento**; «Borrar» y «Hoy», del calendario del navegador. La disposición sigue las dos referencias del usuario; el aspecto sale de los elementos propios (`paper-input`, `paper-icon-button`, `paper-button`, `paper-ripple`, `paper-listbox`, `paper-menu-button`, `iron-dropdown`, `paper-dialog`). [`paper-calendar`](elements/paper-date-picker/paper-calendar.ts), [`paper-date-picker`](elements/paper-date-picker/paper-date-picker.ts), [`paper-date-picker-range`](elements/paper-date-picker/paper-date-picker-range.ts).

### Funcionamiento tomado
- Vistas de días, meses y años; teclado de cada una; `min`, `max` y filtro de días; escribir la fecha en el orden del idioma; selector desplegable, en diálogo (`modal`) o con «Aceptar» (`confirm`); intervalos con vista previa y arrastre de extremos; validación en formularios.

### Apertura y onda, como los menús
- A petición del usuario, el panel y el diálogo (`modal`) se abren y se cierran con la animación de `paper-menu-button`, ahora exportada de [`paper-menu-button-animations.ts`](elements/paper-menu-button/paper-menu-button-animations.ts) y compartida. El calendario conserva su ancho y se va descubriendo; el diálogo recorta solo mientras se anima. `animation` pone otro efecto.
- El icono del calendario hace sobre todo el campo la onda de `paper-dropdown-menu`, con las mismas medidas (`noink` la quita), y no tiene onda propia al pulsarlo (conserva la del foco por teclado). A petición del usuario, pulsar el texto para escribir no hace onda; con `no-typing` sí, porque entonces abre el calendario. Los botones que se añadan al campo tienen la suya.

### Diferencias
- Valores en `AAAA-MM-DD`, como `<input type="date">`; sin adaptadores de fecha: solo calendario gregoriano e `Intl`.
- «Borrar» y «Hoy» en el pie.
- El intervalo es un elemento aparte con un solo campo; el panel lleva las dos fechas, el menú «•••» de intervalos preparados, el mes y el año centrados, franja continua y un tirador que deja solo la semana.
- Los límites se pueden poner con atributos (`disabled-weekdays`, `disabled-dates`, `marked`).
- No se incluyen los intervalos de comparación ni las estrategias de selección propias.

### Fallos corregidos antes de entregar
- **Anterior, de `iron-overlay-behavior`:** un diálogo con fondo declarado dentro de otra superposición quedaba debajo del fondo y no se podía pulsar. El fondo se pone ahora en el plano de la superposición que lo envuelve. [`iron-overlay-manager.ts`](elements/iron-overlay-behavior/iron-overlay-manager.ts).
- Dentro de un diálogo, el panel del intervalo no cabía ni encima ni debajo del campo y salía cortado: en ese caso lo tapa y se ve entero.

### Límites
- Dentro de una superposición que se mueva con `transform` mientras está abierta, el fondo de un diálogo anidado se movería con ella.
- Pruebas en [`paper-date-picker/test`](elements/paper-date-picker/test/paper-date-picker.test.ts) y en [`compat/test`](elements/compat/test/compat.test.ts).
- No probado en Safari, Firefox, pantalla táctil ni lector de pantalla.

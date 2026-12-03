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

# Auditoría técnica de los componentes de Paper

Fecha: 21 de diciembre de 2026. Código revisado: `elements/` en el commit `4147007`.

Es solo un diagnóstico: no se ha cambiado código, API, dependencias ni documentos anteriores.

## 1. Resumen

Paper está en buen estado técnico: 122 elementos, TypeScript estricto sin errores, una sola dependencia (Lit) y 1419 pruebas que pasan. Las piezas se reutilizan de verdad: el menú de elección múltiple y la tabla usan el `paper-checkbox` real, y los selectores de fecha, hora y color usan `paper-input`, `paper-dialog` y `paper-listbox`.

Hay **6 fallos comprobados en el navegador** (P0). Todos tienen arreglo localizado y ninguno obliga a cambiar la API:

1. En la hoja lateral modal, Tab se sale de la hoja.
2. En el cajón, Tab se sale si el último control es un `paper-input`.
3. Quitar del documento un `paper-snackbar` abierto deja la cola parada.
4. En `paper-stepper`, las flechas van al revés cuando la dirección derecha-izquierda viene de un padre.
5. `paper-carousel` deja etiquetas como «3 de 3» desfasadas al añadir o quitar elementos.
6. `iron-form` por POST junta los valores repetidos y no envía bien `multipart/form-data`.

Lo más valioso después es la accesibilidad (rótulos, avisos con tiempo, alto contraste) y un cálculo innecesario en `paper-table` que consume casi todo su tiempo con muchos datos.

## 2. Alcance y método

- **Incluye** los 122 elementos de `elements/`. **No incluye** los documentos congelados ni nada de tarjetas.
- **Lectura del código**: 20 elementos leídos enteros, 17 por partes y 85 solo escaneados con un programa (eventos, partes, observadores, temporizadores, formularios). En las lecturas se quitaron el CSS y los comentarios; el CSS se buscó por patrones, no se revisó línea a línea. La tabla de la sección 9 dice cuál es cada caso. «Sin hallazgos» en un elemento escaneado significa que el escaneo no encontró nada, no que se haya leído entero.
- **Pruebas en marcha**: 53 variantes de marcado en Chrome, con Lit en modo de desarrollo. Se midieron foco, nombres accesibles, contraste, formularios, avisos de Lit, escuchas globales, observadores y tiempos.
- **Marcas**: *Probado* = visto en el navegador o ejecutado. *Leído* = deducido del código.
- **Límites**: no se usó axe-core (habría que descargarlo), ni lectores de pantalla, ni Firefox o Safari. El contraste se midió en estado normal y tema claro. Los tiempos son de un solo equipo: sirven para comparar, no como valores absolutos.

**Prioridades**: P0, falla. P1, accesibilidad o API. P2, mantenimiento y rendimiento. P3, opcional.

## 3. Fallos comprobados (P0)

### F1. `paper-side-sheet` modal: Tab se sale

- **Dónde**: `paper-side-sheet/paper-side-sheet.ts:394-395`.
- **Probado**: con la hoja modal abierta y el foco en su último botón, Tab lleva a un botón de la página. También pasa con `no-close-button` y un `paper-input` al final.
- **Causa**: la lista de paradas supone que el botón de cerrar es el último, pero en el documento va antes del contenido. Además no ve los elementos que delegan el foco, como `paper-input`.
- **Mejora**: usar `getTabbableNodes`, que ya usan los diálogos.

```ts
// Ahora: una lista propia de selectores
const inside = [...this.querySelectorAll('a[href], button, input, …')];
// Propuesta: la misma ayuda que iron-overlay-behavior
const stops = getTabbableNodes(this).filter((node) => node !== this);
```

- **Beneficio**: cumple lo que su documentación promete («Tab no sale») y quita código. **API**: sin cambios.

### F2. `app-drawer`: Tab se sale con un `paper-input` al final

- **Dónde**: `app-layout/app-drawer.ts:46` y `:524`.
- **Probado**: cajón abierto con un botón y un `paper-input`; Tab desde el campo sale a la página.
- **Causa**: misma lista fija de selectores. Viene del original de Polymer.
- **Mejora**: la de F1; conviene arreglar los dos juntos. **API**: `_firstTabStop` y `_lastTabStop` son internos.

### F3. `paper-snackbar`: la cola se para

- **Dónde**: `paper-snackbar/paper-snackbar.ts:129-133`.
- **Probado**: con uno abierto y otro esperando, al quitar el primero del documento el segundo no sale y queda 1 pendiente. Con `hide()` sí funciona.
- **Causa**: al desconectarse pone `active = null`, pero no llama al siguiente.
- **Mejora**: sacar a un método el «pasa al siguiente» de `_onClosed` y llamarlo también ahí.
- **Beneficio**: no se pierden avisos en aplicaciones que cambian de página. **API**: sin cambios.

### F4. `paper-stepper`: flechas al revés en derecha-izquierda

- **Dónde**: `paper-stepper/paper-stepper.ts:398`.
- **Probado**: dentro de `<div dir="rtl">`, la flecha izquierda desde el paso 1 lleva al 3 en vez de al 2.
- **Causa**: mira el atributo `dir` del propio elemento y no la dirección heredada.

```ts
const rtl = getComputedStyle(this).direction === 'rtl'; // como paper-tree, paper-slider e iron-menu-behavior
```

- **API**: sin cambios.

### F5. `paper-carousel`: etiquetas desfasadas

- **Dónde**: `paper-carousel/paper-carousel.ts:328`.
- **Probado**: con dos tarjetas, se añade una y se quita la primera: quedan «2 de 2» y «3 de 3».
- **Causa**: solo pone la etiqueta si no hay ninguna, así que toma la suya por una del autor.
- **Mejora**: recordar en un `WeakSet` cuáles puso y volver a escribir solo esas. **API**: sin cambios.

### F6. `iron-form`: envíos POST incorrectos

- **Dónde**: `iron-ajax/iron-request.ts:226-237` e `iron-form/iron-form.ts:273`.
- **Probado** (interceptando el envío):
  - Dos casillas con el mismo nombre salen como `c=a%2Cb` en vez de `c=a&c=b`.
  - Con `enctype="multipart/form-data"` el cuerpo enviado es `[object Object]`.
- **Leído**: los archivos se omiten sin avisar.
- **Origen**: la unión de valores está igual en Polymer, donde consta como tarea pendiente.
- **Mejora**: escribir una pareja `nombre=valor` por cada valor y, en `multipart/form-data`, enviar un `FormData` sin poner `content-type` a mano.
- **Posible incompatibilidad**: un servidor adaptado a `a,b` recibiría los valores separados. Debe ir en las notas de versión.

## 4. Accesibilidad y API (P1)

| Id | Hallazgo | Evidencia | Mejora | API o riesgo |
|---|---|---|---|---|
| A1 | `paper-tooltip` no se enlaza con su destino (`aria-describedby`), no se cierra con Escape y se oculta al pasar el puntero sobre él | Probado: enlace y Escape. Leído: puntero (`paper-tooltip.ts:218`). Igual en Polymer | Poner `aria-describedby` si el rótulo no repite el nombre; Escape lo cierra; permitir el puntero encima | Añade un atributo al destino; respetar el que ya tenga |
| A2 | Los avisos se cierran aunque el foco esté en su botón | Probado: con el foco en «Deshacer», se cierra a su hora (`paper-toast.ts:189`) | Parar el tiempo mientras haya foco o puntero dentro | El aviso puede durar más |
| A3 | `paper-slider` con `noink` no muestra el foco de teclado | Probado con Tab real. Está escrito así a propósito (`paper-slider-shared.ts:87`) | Decidir: conservar el halo de foco, como hacen la casilla y el botón de icono con `noink` | Cambio visual pequeño |
| A4 | El `aria-controls` de `paper-stepper` apunta a un `id` que está en otro árbol | Probado: no resuelve a ningún elemento (`paper-step.ts`, `paper-stepper.ts:239`) | `ariaControlsElements`, como ya hace `paper-autocomplete` | Sin cambios |
| A5 | Ningún elemento trata el alto contraste (`forced-colors`) | Leído: 0 de 122. Falta verlo en Windows | Empezar por los que muestran su estado solo con el fondo: interruptor, casilla, deslizador, progreso, pestañas | Solo afecta a ese modo |
| A6 | 23 elementos se animan sin mirar `prefers-reduced-motion` en su archivo | Leído. Muchos vienen así de Polymer | Quitar los movimientos grandes; los cambios de color pueden quedarse | Solo afecta a quien lo pide en su sistema |
| A7 | La participación en formularios es desigual | Probado, ver abajo | Igualar la API | Solo añade |
| A8 | Textos fijos en español en `paper-swatch-picker` (`:51`, `:362`, `:572`, `:673`) y `paper-carousel` («carrusel», «1 de 3») | Leído | Propiedad `labels`, como en los selectores de fecha | Solo añade |
| A9 | Contraste algo menor de 4,5:1 | Probado: iniciales de `paper-avatar` 4,10; texto «Buscar» de `paper-search` 4,24 | Oscurecer un poco esos dos colores | Cambio visual mínimo |
| A10 | `iron-list` pone `aria-selected` en filas sin rol | Probado (`iron-list.ts:300`) | Poner `listbox`/`option` solo si hay elección y el autor no puso rol | Respetar los roles del autor |

**A6, elementos**: `app-box`, `app-drawer-layout`, `app-header`, `iron-image`, `iron-overlay-backdrop`, `paper-button`, `paper-card`, `paper-checkbox`, `paper-chip`, `paper-fab`, `paper-input-container`, `paper-progress`, `paper-radio-button`, `paper-ripple`, `paper-slider`, `paper-step`, `paper-tab`, `paper-tabs`, `paper-toast`, `paper-toggle-button`, `paper-toolbar`, `paper-tooltip`, `paper-tree-node`.

**A7, detalle**:

- No envían valor en un `<form>`: `paper-color-picker` y `paper-segmented-button`. `paper-listbox` e `iron-autogrow-textarea` tampoco, pero son piezas de otros que sí lo envían.
- `paper-color-picker` no tiene `disabled`. `paper-swatch-picker` sí tiene las dos cosas.
- `paper-slider` y `paper-swatch-picker` no tienen `checkValidity()`, `reportValidity()` ni `validity`.
- `paper-swatch-picker` no recupera su valor al volver atrás en el navegador.
- Ninguno de los comprobados ofrece `willValidate` ni `setCustomValidity()`.
- Bien resuelto: con `<fieldset disabled>`, los controles de formulario dejan de enviarse y de recibir el foco. En `paper-calendar` el contenido queda `inert` y Tab lo salta (probado con teclado real).

## 5. Mantenimiento y rendimiento (P2)

### M1. Código de formulario repetido

- **Medido**: `paper-autocomplete` y `paper-timepicker` comparten 39 nombres de método y 21 son idénticos. La base de fechas y `paper-timepicker` comparten 41 y 17 son idénticos (`form`, `validity`, `checkValidity`, `_isDisabled`, `_notify`…).
- **Mejora**: un mixin de campo de formulario en `iron-behaviors/`, con lo que ya es igual y nada más.
- **Beneficio**: A7 se arregla en un solo sitio.
- **Riesgo**: medio, toca muchos controles. Hacerlo elemento a elemento con las pruebas actuales.

### M2. `paper-slider` y `paper-slider-range`

13 de sus 31 métodos comunes son idénticos. Pueden pasar a `paper-slider-shared.ts`, que ya existe. No conviene unir los dos elementos: su manejo de uno y dos tiradores es distinto.

### M3. Dos conversores de color

`paper-color-picker.ts:30` y `:51` repiten lo que ya hace `paper-swatch-picker/swatch-colors.ts`. Usar uno solo daría además los mismos formatos de entrada en los dos.

**No son elementos duplicados**: uno elige entre paletas guardadas y el otro cualquier color. Sí se solapan en la vista «Personalizado», que podría usar `paper-color-picker`; antes habría que decidir si se pierde la rueda de color.

### M4. Funciones pequeñas repetidas

`chunks`, `kebab`, `ids`, `isPlainObject`, `isMissing`, `NUMERIC` y `PUBLIC_HEADERS` están en dos archivos cada una. Son pocas líneas: basta con unirlas cuando se toque su archivo. `PUBLIC_HEADERS` primero, porque decide qué respuestas se guardan en disco.

### M5. `paper-table` calcula totales que nadie muestra

- **Dónde**: `paper-table/paper-table.ts:1520`, llamado en `:1624` y `:1628`.
- **Probado**: con 50.000 datos, `virtual` y sin pie, elegir una fila tarda 327 ms y 321 son del cálculo de totales.
- **Mejora**: calcular solo si una columna tiene `footer` o hay resumen.

```ts
if (this._specs.some((spec) => spec.footer) || this._slotTemplate('summary')) this._aggregate(…);
```

- **Beneficio**: quita cerca del 98 % de ese tiempo. **API**: sin cambios.

| Filas | Modo | Poner datos | Elegir una |
|---|---|---|---|
| 100 | normal | 50 ms | 9 ms |
| 1.000 | normal | 431 ms | 57 ms |
| 10.000 | `virtual` | 79 ms | 69 ms |
| 50.000 | `virtual` | 331 ms | 326 ms |

### M6. `paper-calendar` crea una onda por día

- **Dónde**: `paper-date-picker/paper-calendar.ts:580` y `:600`.
- **Probado**: 31 `paper-ripple` por mes. Crear solo esas ondas cuesta 0,74 ms, frente a 2,25 ms del calendario entero: alrededor de un tercio. Es el elemento más lento de crear de los 53 medidos.
- **Mejora**: crear la onda al pulsar, como ya hace `paper-ripple-behavior`.

### M7. Actualizaciones dobles

**Probado**: Lit avisa de que `paper-carousel`, `paper-slider-range` y `paper-input-container` cambian una propiedad al terminar de dibujarse y se dibujan dos veces. En el carrusel puede ser inevitable, porque mide su ancho. En los otros dos conviene mirar si el cambio cabe en `willUpdate`.

### M8. Uso en servidor (SSR)

- **Probado**: en Node se importan 57 módulos y fallan 66; 62 de ellos por una sola línea, `iron-behaviors/composition.ts:81`, que usa `document` al cargarse.
- **Mejora**: proteger esa línea. Es barato y evita errores al importar en Next, Astro o pruebas en Node.
- **No se recomienda** ahora el dibujado completo en servidor: muchos elementos miden el documento y no hay quien lo pida.

### M9. Documentación para herramientas

- No hay `custom-elements.json`, y solo 46 archivos usan `@fires`, `@slot` o `@csspart`. Sin él los editores no autocompletan. Puede generarse al compilar, sin dependencia para quien usa Paper.
- `package.json` de Paper no tiene `sideEffects`. **No poner `false`**: el empaquetador quitaría los registros de los elementos. Si se añade, debe listar los archivos que registran.
- Eventos y partes que existen y no están documentados:

| Elemento | Eventos | Partes |
|---|---|---|
| `app-box` | — | `background-front-layer` |
| `app-drawer` | `app-reset-layout` | `content-container`, `scrim` |
| `app-header-layout` | — | `content` |
| `app-localstorage-document` | `app-local-storage-changed` | — |
| `iron-ajax` | `debounce-duration-changed`, `iron-request-progress-changed` | — |
| `iron-filter` | `iron-filter-error` | — |
| `paper-autocomplete` | — | `field` |
| `paper-card-stack` | — | `deck`, `indicator` |
| `paper-cell` | — | `content` |
| `paper-expansion-panel` | — | `content-action` |
| `paper-listbox` | — | `error` |
| `paper-paginator` | — | `root` |
| `paper-radio-button` | `paper-radio-button-reset` | — |
| `paper-row` | `expanded-changed`, `paper-row-cells`, `selected-changed` | — |
| `paper-search` | `input` | `scrim` |
| `paper-step` | — | `note`, `number` |
| `paper-stepper` | — | `content`, `headers` |
| `paper-table` | `sort-by-changed` | — |
| `paper-timepicker` | — | `field` |
| `paper-toast` | `iron-announce` | `label` |

### M10. Pruebas

- Hay 109 archivos de pruebas y una suite de compatibilidad, pero ninguna prueba automática de accesibilidad ni ejecución en GitHub.
- `paper-navigation-item`, `paper-segment` y `paper-tree-node` no tienen carpeta de pruebas propia; se prueban con su contenedor.
- **Mejora**: una prueba común que recorra los elementos y compruebe nombre, rol, `id` enlazados, trampa de foco y RTL. Habría detectado F1, F2, F4 y A4. axe-core solo como dependencia de desarrollo, si se aprueba.

### M11. Una opción más de TypeScript, gratis

**Probado**: con `noUncheckedIndexedAccess` el proyecto compila con 0 errores. Activarla protege el código nuevo sin tocar el actual.

### M12. `opened-changed` no es uniforme

**Probado**: en `paper-side-sheet` no burbujea. **Leído**: en los diálogos y superposiciones sí. Conviene documentarlo y no cambiarlo: si empezara a burbujear, activaría escuchas ajenas.

## 6. Opcional (P3)

- **O1. `role="switch"` en `paper-toggle-button`**. Hoy usa `button` con `aria-pressed`, válido e igual que Polymer. `switch` lo describe mejor, pero cambia lo que anuncian los lectores de pantalla y puede romper pruebas ajenas. Dejarlo para una versión mayor.
- **O2. `paper-input-container.ts:433`** no desconecta su observador al salir del documento. **No es una fuga demostrada**: solo mira su propia etiqueta, que se libera con él. Es una cuestión de orden.
- **O3. `paper-table virtual` sin altura** dibuja todas las filas: con 10.000, elegir una tarda 2,4 s. Un aviso en la consola evitaría el error.

## 7. Seguridad

No se encontró ninguna vulnerabilidad en lo revisado.

- Un solo `innerHTML` en todo el código, en `iron-icons/define-iconset.ts:31`. Interpreta lo que recibe y ya avisa de que no se le pasen datos ajenos. Aceptable.
- Las plantillas de `iron-list` y `paper-table` tratan los datos como texto y bloquean `on…`, `innerHTML`, `srcdoc` y direcciones `javascript:`.
- La caché no guarda en disco las peticiones con credenciales, con cabeceras propias o marcadas `private`, y descarta `__proto__` al leer.
- No hay `eval`, `new Function` ni `unsafeHTML`.

## 8. Lo que no conviene cambiar

| Qué | Por qué se queda |
|---|---|
| `paper-button` sin contorno propio | Decisión tomada: igual que el original |
| `XMLHttpRequest` en `iron-ajax` | Da progreso y petición síncrona, que son parte de su API. `fetch` no aporta nada aquí |
| Propiedades sin decoradores | Funciona sin opciones especiales y equivale a los decoradores |
| `<button>` nativos en calendario, muestras y cabeceras | Son celdas y pestañas propias, no un `paper-button`: ya dan foco y teclado |
| Superposiciones propias en vez de `<dialog>` o `popover` | Tienen animaciones, pila y API heredadas. Migrar rompe compatibilidad sin un fallo que lo pida |
| Carga diferida dentro de los elementos | Cada elemento ya se importa por separado. Meter `import()` los haría asíncronos |

**Estándares modernos**: Custom Elements, Shadow DOM, variables CSS, `slot`, `::part`, `ElementInternals` y tipos en `HTMLElementTagNameMap` ya se usan bien. Lo pendiente es A5, A7, M8 y M9.

**Peso de cada elemento**, con lo que importa, sin minificar y sin contar Lit:

| Elemento | Módulos | gzip |
|---|---|---|
| `paper-tooltip` | 2 | 4 KB |
| `paper-button` | 6 | 10 KB |
| `paper-input` | 12 | 12 KB |
| `paper-dialog` | 28 | 18 KB |
| `paper-dropdown-menu` | 51 | 44 KB |
| `paper-table` | 29 | 60 KB |
| `paper-date-picker` | 58 | 90 KB |
| `paper-swatch-picker` | 82 | 138 KB |

## 9. Inventario

80 elementos vienen de Polymer y 42 son propios. En 64 no hay ningún hallazgo. «Formulario» indica si envía valor en un `<form>`.

Los códigos remiten a las secciones 3 a 6. A5, M8 y M11 son generales y no se repiten en la tabla.

| Elemento | Líneas | Origen | Formulario | Lectura | Estado | Hallazgos | Usa |
|---|---|---|---|---|---|---|---|
| `app-box` | 134 | Polymer | — | Escaneado | Mejorable | M9, A6 | — |
| `app-drawer` | 560 | Polymer | — | Por partes | Falla comprobada | F2, M9 | — |
| `app-drawer-layout` | 172 | Polymer | — | Escaneado | Mejorable | A6 | `app-drawer`, `iron-media-query` |
| `app-header` | 308 | Polymer | — | Escaneado | Mejorable | A6 | — |
| `app-header-layout` | 156 | Polymer | — | Escaneado | Correcto, con notas | M9 | — |
| `app-indexeddb-mirror` | 262 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-localstorage-document` | 225 | Polymer | — | Escaneado | Correcto, con notas | M9 | — |
| `app-location` | 127 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-location`, `iron-query-params` |
| `app-media-audio` | 129 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-media-devices` | 146 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-media-image-capture` | 346 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-media-recorder` | 234 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-media-stream` | 192 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-media-video` | 225 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-media-waveform` | 133 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-route` | 427 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-query-params` |
| `app-route-converter` | 45 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `app-toolbar` | 67 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-a11y-announcer` | 87 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-a11y-keys` | 99 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-ajax` | 393 | Polymer | — | Entero | Correcto, con notas | M9 | `iron-request` |
| `iron-autogrow-textarea` | 312 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-cache` | 464 | Propio | — | Por partes | Sin hallazgos | — | — |
| `iron-collapse` | 279 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-dropdown` | 198 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-filter` | 513 | Propio | — | Escaneado | Correcto, con notas | M9 | — |
| `iron-form` | 366 | Polymer | — | Entero | Falla comprobada | F6 | `iron-ajax` |
| `iron-group` | 231 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `iron-icon` | 146 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-meta` |
| `iron-iconset` | 170 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-meta` |
| `iron-iconset-svg` | 139 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-meta` |
| `iron-image` | 243 | Polymer | — | Escaneado | Mejorable | A6 | — |
| `iron-input` | 169 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-a11y-announcer` |
| `iron-label` | 122 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-list` | 682 | Polymer | — | Por partes | Mejorable | A10 | — |
| `iron-localstorage` | 212 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-location` | 203 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-media-query` | 94 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-meta` | 140 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-overlay-backdrop` | 84 | Polymer | — | Escaneado | Mejorable | A6 | — |
| `iron-pages` | 90 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-paginate` | 606 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `iron-query-params` | 98 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-request` | 246 | Polymer | — | Entero | Falla comprobada | F6 | — |
| `iron-scroll-threshold` | 165 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-selector` | 17 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `iron-sort` | 311 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `iron-swipeable-container` | 561 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `neon-animatable` | 29 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `neon-animated-pages` | 180 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-accordion` | 139 | Propio | — | Escaneado | Sin hallazgos | — | `paper-expansion-panel` |
| `paper-app-bar` | 309 | Propio | — | Escaneado | Sin hallazgos | — | `iron-icon`, `paper-icon-button`, `paper-item`, `paper-listbox`, `paper-menu-button` |
| `paper-autocomplete` | 1024 | Propio | Sí | Por partes | Correcto, con notas | M1, M9 | `iron-dropdown`, `paper-input`, `paper-item`, `paper-item-body`, `paper-listbox` |
| `paper-avatar` | 200 | Propio | — | Escaneado | Mejorable | A9 | `iron-icon` |
| `paper-badge` | 206 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-icon` |
| `paper-bottom-sheet` | 170 | Propio | — | Entero | Sin hallazgos | — | `paper-dialog` |
| `paper-button` | 185 | Polymer | — | Escaneado | Mejorable | A6 | `paper-ripple` |
| `paper-calendar` | 985 | Propio | Sí | Por partes | Correcto, con notas | M1, M6 | `iron-icon`, `paper-button`, `paper-icon-button`, `paper-ripple` |
| `paper-card` | 183 | Polymer | — | Escaneado | Mejorable | A6 | `iron-image` |
| `paper-card-stack` | 376 | Propio | — | Escaneado | Correcto, con notas | M9 | — |
| `paper-carousel` | 503 | Propio | — | Entero | Falla comprobada | F5, A8, M7 | — |
| `paper-cell` | 147 | Propio | — | Escaneado | Correcto, con notas | M9 | — |
| `paper-checkbox` | 270 | Polymer | Sí | Entero | Mejorable | A6 | — |
| `paper-chip` | 312 | Propio | — | Escaneado | Mejorable | A6 | `iron-icon`, `paper-icon-button` |
| `paper-color-picker` | 427 | Propio | — | Entero | Mejorable | A7, M3 | `paper-input`, `paper-slider` |
| `paper-column` | 146 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `paper-date-picker` | 90 | Propio | Sí | Por partes | Correcto, con notas | M1 | — |
| `paper-date-picker-range` | 372 | Propio | Sí | Por partes | Correcto, con notas | M1 | `paper-icon-button`, `paper-input`, `paper-item`, `paper-listbox`, `paper-menu-button` |
| `paper-dialog` | 143 | Polymer | — | Entero | Sin hallazgos | — | — |
| `paper-dialog-scrollable` | 221 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-divider` | 103 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `paper-dropdown-menu` | 141 | Polymer | Sí | Por partes | Correcto, con notas | M1 | `iron-icon`, `paper-input`, `paper-ripple` |
| `paper-dropdown-menu-light` | 231 | Polymer | Sí | Por partes | Correcto, con notas | M1 | `iron-icon` |
| `paper-dropdown-menu-multi` | 228 | Propio | Sí | Por partes | Correcto, con notas | M1 | `paper-dropdown-menu` |
| `paper-expansion-panel` | 432 | Propio | — | Escaneado | Correcto, con notas | M9 | `iron-collapse`, `iron-icon`, `paper-item-body`, `paper-ripple` |
| `paper-fab` | 145 | Polymer | — | Escaneado | Mejorable | A6 | `iron-icon` |
| `paper-icon-button` | 152 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-icon`, `paper-ripple` |
| `paper-icon-button-light` | 141 | Polymer | — | Escaneado | Sin hallazgos | — | `paper-ripple` |
| `paper-icon-item` | 31 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-input` | 252 | Polymer | Sí | Entero | Sin hallazgos | — | `iron-input`, `paper-input-container` |
| `paper-input-char-counter` | 63 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-input-container` | 543 | Polymer | — | Por partes | Mejorable | M7, O2, A6 | — |
| `paper-input-error` | 71 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-item` | 66 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-item-body` | 70 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-listbox` | 111 | Polymer | — | Entero | Correcto, con notas | M9 | — |
| `paper-menu` | 464 | Propio | — | Escaneado | Sin hallazgos | — | `paper-divider`, `paper-item` |
| `paper-menu-button` | 295 | Polymer | — | Escaneado | Sin hallazgos | — | `iron-dropdown` |
| `paper-navigation-bar` | 174 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `paper-navigation-drawer` | 119 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `paper-navigation-item` | 202 | Propio | — | Escaneado | Correcto, con notas | M10 | `iron-icon`, `paper-badge` |
| `paper-navigation-rail` | 238 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `paper-page-indicator` | 309 | Propio | — | Escaneado | Sin hallazgos | — | — |
| `paper-paginator` | 317 | Propio | — | Escaneado | Correcto, con notas | M9 | `iron-icon`, `paper-dropdown-menu`, `paper-icon-button`, `paper-item`, `paper-listbox` |
| `paper-progress` | 441 | Polymer | — | Escaneado | Mejorable | A6 | — |
| `paper-radio-button` | 190 | Polymer | Sí | Entero | Mejorable | M9, A6 | — |
| `paper-radio-group` | 168 | Polymer | — | Escaneado | Sin hallazgos | — | `paper-radio-button` |
| `paper-ripple` | 368 | Polymer | — | Escaneado | Mejorable | A6 | — |
| `paper-row` | 260 | Propio | — | Escaneado | Correcto, con notas | M9 | `iron-collapse`, `paper-checkbox` |
| `paper-search` | 295 | Propio | Sí | Entero | Mejorable | A9, M9 | `iron-icon`, `paper-autocomplete`, `paper-icon-button` |
| `paper-segment` | 140 | Propio | — | Escaneado | Correcto, con notas | M10 | `iron-icon` |
| `paper-segmented-button` | 112 | Propio | — | Escaneado | Mejorable | A7 | `paper-segment` |
| `paper-side-sheet` | 435 | Propio | — | Entero | Falla comprobada | F1 | `paper-icon-button` |
| `paper-slider` | 593 | Polymer | Sí | Entero | Mejorable | A3, A7, M2, A6 | `paper-input`, `paper-progress` |
| `paper-slider-range` | 630 | Propio | Sí | Por partes | Mejorable | A3, A7, M2, M7 | `paper-input`, `paper-progress` |
| `paper-snackbar` | 163 | Propio | — | Entero | Falla comprobada | F3, A2 | `paper-button`, `paper-icon-button`, `paper-toast` |
| `paper-spinner` | 33 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-spinner-lite` | 30 | Polymer | — | Escaneado | Sin hallazgos | — | — |
| `paper-step` | 363 | Propio | — | Por partes | Mejorable | A4, M9, A6 | `iron-collapse`, `iron-icon`, `paper-ripple` |
| `paper-stepper` | 431 | Propio | — | Entero | Falla comprobada | F4, A4, M9 | `paper-step` |
| `paper-swatch-picker` | 1321 | Polymer | Sí | Por partes | Mejorable | A7, A8, M3 | `iron-collapse`, `iron-icon`, `paper-button`, `paper-dropdown-menu`, `paper-expansion-panel`, `paper-icon-button`, `paper-input`, `paper-item`, `paper-listbox`, `paper-menu-button`, `paper-slider`, `paper-tab`, `paper-tabs` |
| `paper-tab` | 138 | Polymer | — | Escaneado | Mejorable | A6 | — |
| `paper-table` | 1850 | Propio | — | Entero | Correcto, con notas | M5, O3, M9 | `iron-icon`, `paper-cell`, `paper-checkbox`, `paper-column`, `paper-item-body`, `paper-row` |
| `paper-tabs` | 594 | Polymer | — | Por partes | Mejorable | A6 | `paper-icon-button`, `paper-tab` |
| `paper-textarea` | 168 | Polymer | Sí | Escaneado | Sin hallazgos | — | `iron-autogrow-textarea`, `paper-input-container` |
| `paper-timepicker` | 909 | Propio | Sí | Por partes | Correcto, con notas | M1, M9 | `iron-dropdown`, `paper-icon-button`, `paper-input`, `paper-item`, `paper-listbox` |
| `paper-toast` | 207 | Polymer | — | Entero | Mejorable | A2, M9, A6 | `iron-a11y-announcer` |
| `paper-toggle-button` | 319 | Polymer | Sí | Entero | Mejorable | O1, A6 | `paper-ripple` |
| `paper-toolbar` | 356 | Polymer | — | Escaneado | Mejorable | A6 | — |
| `paper-tooltip` | 419 | Polymer | — | Por partes | Mejorable | A1, A6 | — |
| `paper-tree` | 249 | Propio | — | Entero | Sin hallazgos | — | `paper-tree-node` |
| `paper-tree-node` | 263 | Propio | — | Escaneado | Mejorable | M10, A6 | `iron-collapse`, `iron-icon` |

## 10. Dependencias que más pesan

Cuántos elementos importan directamente cada módulo. Un cambio aquí exige la suite completa:

| Módulo | Elementos |
|---|---|
| `paper-styles/typography` | 28 |
| `iron-behaviors/composition` | 22 |
| `iron-behaviors/element-link` | 20 |
| `iron-behaviors/helper-slot` | 16 |
| `iron-icon/iron-icon` | 16 |
| `paper-icon-button/paper-icon-button` | 10 |
| `iron-resizable-behavior/iron-resizable-behavior` | 8 |
| `iron-behaviors/iron-control-state` | 8 |
| `paper-input/paper-input` | 8 |
| `paper-ripple/paper-ripple` | 8 |
| `paper-item/paper-item` | 7 |
| `iron-behaviors/row-action` | 6 |

## 11. Plan de evolución

| Fase | Qué | Por qué en este orden |
|---|---|---|
| 1 | F1 a F6, cada uno con su prueba | Son fallos y casi todos locales. F1 y F2 juntos. F6 con nota de versión |
| 2 | M5, M11 y la línea de M8 | Muy poco cambio y beneficio medido |
| 3 | A1, A2, A4, A9, A10 y la prueba común de M10 | La prueba primero, para que lo arreglado no vuelva a romperse |
| 4 | M1 y después A7 | El mixin evita repetir la mejora en cada control |
| 5 | A5, A6 y A8 | Afectan a muchos elementos; conviene verlos junto al original |
| 6 | M2, M3, M4, M6, M7 y M9 | Mantenimiento, sin urgencia |
| Versión mayor | O1 | Cambia lo que anuncian los lectores |

**Decisiones pendientes del responsable**: A3 (foco del deslizador con `noink`), O1 (`switch`), la vista «Personalizado» de M3 y si se admite axe-core para desarrollo.

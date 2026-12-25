Un cuadro sobre la página para pedir una decisión o enseñar un detalle. Se cierra con sus botones, con Escape o pulsando fuera.

## Demostración

```html playground modal with-backdrop animation=fade|scale|slide-down|slide-up|slide-left|slide-right horizontal-align=left|center|right vertical-align=top|middle|bottom --paper-dialog-background-color --paper-dialog-color --paper-dialog-button-color
<paper-button raised id="salir">Salir</paper-button>

<paper-dialog for="salir">
  <h2>¿Guardar los cambios?</h2>
  <p>Si no los guarda, se pierden.</p>
  <div class="buttons">
    <paper-button dialog-dismiss>Descartar</paper-button>
    <paper-button dialog-confirm autofocus>Guardar</paper-button>
  </div>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
stage.querySelector('#salir').click();
await until(() => dialogo.opened && dialogo.contains(document.activeElement), 'abre y toma el foco');
equal(document.activeElement.textContent, 'Guardar', 'el de autofocus');
stage.querySelector('[dialog-confirm]').click();
await until(() => getComputedStyle(dialogo).display === 'none', 'cierra');
equal(dialogo.closingReason.confirmed, true, 'con qué botón');
```

## Cuándo usarlo

Cuando hay que parar a la persona: confirmar algo que no se deshace, pedir un dato corto o enseñar un detalle sin salir de la página.

| Si hace falta | Es mejor |
| --- | --- |
| Decir que algo ha ido bien | `paper-toast` |
| Ofrecer deshacerlo | `paper-snackbar` |
| Elegir entre varias acciones en un teléfono | `paper-bottom-sheet` |
| Filtros o detalles al lado del contenido | `paper-side-sheet` |
| Unas pocas opciones junto a un botón | `paper-menu` |

## Uso básico

`for` lleva el `id` de lo que lo abre. Dentro van un `h2`, el contenido y un elemento con la clase `buttons`.

```html demo
<paper-button id="abrir">Ver el horario</paper-button>

<paper-dialog for="abrir">
  <h2>Horario</h2>
  <p>De lunes a viernes, de nueve a seis.</p>
  <div class="buttons"><paper-button dialog-dismiss>Cerrar</paper-button></div>
</paper-dialog>

<script type="module">
  import '@peipers/paper-dialog';
  import '@peipers/paper-button';
</script>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
stage.querySelector('#abrir').click();
await until(() => dialogo.opened, 'abre');
stage.querySelector('[dialog-dismiss]').click();
await until(() => !dialogo.opened, 'cierra');
```

## Ejemplos

### Saber qué se eligió

`iron-overlay-closed` trae el motivo. `confirmed` es verdadero con `dialog-confirm` y falso con `dialog-dismiss`; `canceled` es verdadero con Escape o al pulsar fuera.

```html demo
<paper-button id="borrar">Borrar la foto</paper-button>
<span id="respuesta" role="status"></span>

<paper-dialog id="pregunta" for="borrar">
  <h2>¿Borrar la foto?</h2>
  <p>No se puede deshacer.</p>
  <div class="buttons">
    <paper-button dialog-dismiss autofocus>No</paper-button>
    <paper-button dialog-confirm>Borrar</paper-button>
  </div>
</paper-dialog>

<script type="module">
  const respuesta = document.getElementById('respuesta');
  document.getElementById('pregunta').addEventListener('iron-overlay-closed', (event) => {
    const { confirmed, canceled } = event.detail;
    if (canceled) respuesta.textContent = 'Sin contestar';
    else respuesta.textContent = confirmed ? 'Borrada' : 'Se queda';
  });
</script>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const dicho = () => stage.querySelector('#respuesta').textContent;
stage.querySelector('#borrar').click();
await until(() => dialogo.contains(document.activeElement), 'abre');
stage.querySelector('[dialog-confirm]').click();
await until(() => dicho() === 'Borrada', 'confirmado');
stage.querySelector('#borrar').click();
await until(() => dialogo.contains(document.activeElement), 'abre otra vez');
key(document.activeElement, 'keydown', 'Escape');
await until(() => dicho() === 'Sin contestar', 'cancelado');
```

### Que haya que contestar

Con `modal` solo lo cierran sus botones. La página se oscurece y el tabulador no sale de él.

```html demo
<paper-button id="condiciones">Empezar</paper-button>

<paper-dialog for="condiciones" modal restore-focus-on-close>
  <h2>Antes de empezar</h2>
  <p>La prueba dura una hora y no se puede parar.</p>
  <div class="buttons">
    <paper-button dialog-dismiss>Ahora no</paper-button>
    <paper-button dialog-confirm autofocus>Empezar</paper-button>
  </div>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
stage.querySelector('#condiciones').click();
await until(() => dialogo.contains(document.activeElement), 'abre');
key(document.activeElement, 'keydown', 'Escape');
await wait(50);
equal(dialogo.opened, true, 'Escape no lo cierra');
equal(dialogo.getAttribute('aria-modal'), 'true', 'lo dice');
stage.querySelector('[dialog-dismiss]').click();
await until(() => !dialogo.opened, 'su botón sí');
```

### Pedir un dato

`autofocus` en el campo deja escribir sin tocar nada más.

```html demo
<paper-button id="carpeta">Carpeta nueva</paper-button>

<paper-dialog for="carpeta" style="width: 280px">
  <h2>Carpeta nueva</h2>
  <paper-input label="Nombre" autofocus></paper-input>
  <div class="buttons">
    <paper-button dialog-dismiss>Cancelar</paper-button>
    <paper-button dialog-confirm>Crear</paper-button>
  </div>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
stage.querySelector('#carpeta').click();
await until(() => document.activeElement === stage.querySelector('paper-input'), 'el campo');
dialogo.close();
```

### Con movimiento

Por omisión sale de golpe. `animation` elige cómo entra y sale: `fade`, `scale`, `slide-down`, `slide-up`, `slide-left` o `slide-right`.

```html demo
<paper-button id="crece">Abrir creciendo</paper-button>

<paper-dialog for="crece" animation="scale">
  <h2>Novedades</h2>
  <p>Las fotos se ordenan ahora por fecha.</p>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const abierto = count(dialogo, 'iron-overlay-opened');
stage.querySelector('#crece').click();
await until(() => abierto() === 1, 'termina de entrar');
dialogo.close();
await until(() => getComputedStyle(dialogo).display === 'none', 'y de salir');
```

### Junto a lo que lo abre

Con `horizontal-align` o `vertical-align` no se centra: se alinea con lo que se pulsó.

```html demo
<paper-button id="ayuda" raised>¿Qué es esto?</paper-button>

<paper-dialog for="ayuda" horizontal-align="left" vertical-align="top" no-overlap
  style="margin: 0; width: 240px">
  <p>El número que hay detrás de la tarjeta.</p>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const boton = stage.querySelector('#ayuda');
boton.scrollIntoView({ block: 'center' });
boton.click();
await until(() => dialogo.offsetWidth === 240, 'a la vista');
const sale = Math.abs(dialogo.getBoundingClientRect().left - boton.getBoundingClientRect().left);
equal(sale < 2, true, 'empieza donde el botón');
dialogo.close();
```

### No perder lo escrito

`iron-overlay-canceled` avisa antes de cerrarse con Escape o al pulsar fuera, y se puede evitar.

```html demo
<paper-button id="nota-abrir">Escribir una nota</paper-button>

<paper-dialog id="nota" for="nota-abrir" style="width: 280px">
  <h2>Nota</h2>
  <paper-input label="Texto" autofocus></paper-input>
  <div class="buttons"><paper-button dialog-confirm>Guardar</paper-button></div>
</paper-dialog>

<script type="module">
  const nota = document.getElementById('nota');
  nota.addEventListener('iron-overlay-canceled', (event) => {
    if (nota.querySelector('paper-input').value) event.preventDefault();
  });
</script>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const campo = stage.querySelector('paper-input');
stage.querySelector('#nota-abrir').click();
await until(() => document.activeElement === campo, 'abre');
type(campo, 'Comprar pan');
key(input(campo), 'keydown', 'Escape');
await wait(50);
equal(dialogo.opened, true, 'con algo escrito se queda');
type(campo, '');
key(input(campo), 'keydown', 'Escape');
await until(() => !dialogo.opened, 'vacío se cierra');
```

## Anatomía

```html anatomy
<paper-dialog style="width: 240px; margin: 0">
  <h2>¿Borrar la foto?</h2>
  <p>No se puede deshacer.</p>
  <div class="buttons">
    <paper-button dialog-dismiss>No</paper-button>
    <paper-button dialog-confirm>Borrar</paper-button>
  </div>
</paper-dialog>
```

```js anatomy
document.querySelector('paper-dialog').open();
```

1. **Título** (`h2`, arriba): de 20 px, a 24 de los bordes. Es también el nombre del diálogo.
2. **Contenido** (`p`, izquierda): cualquier elemento, con 24 px a los lados y 20 por encima.
3. **Botones** (`.buttons`, abajo): al final, en el color principal.
4. **Cuadro** (`:host`, derecha): sin esquinas redondeadas, con la sombra de lo que está por encima de todo.

## Estructura interna

```html structure
<slot></slot>
```

Todo lo que se ve es de la página: el diálogo pone el cuadro, los márgenes y el comportamiento.

## Estilos internos

<!-- css :host -->

Los márgenes de lo que se le pone dentro:

<!-- css :host > ::slotted(h2) -->

<!-- css :host > ::slotted(.buttons) -->

## Personalización

```html demo
<style>
  .noche {
    --paper-dialog-background-color: #263238;
    --paper-dialog-color: #eceff1;
    --paper-dialog-button-color: #80cbc4;
  }
</style>

<paper-button id="noche-abrir">De otro color</paper-button>
<paper-dialog class="noche" for="noche-abrir">
  <h2>Modo noche</h2>
  <p>Los colores son del diálogo, y los botones llevan el suyo.</p>
  <div class="buttons"><paper-button dialog-dismiss>Cerrar</paper-button></div>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const color = (one) => getComputedStyle(one).color;
equal(getComputedStyle(dialogo).backgroundColor, 'rgb(38, 50, 56)', 'el fondo');
equal(color(dialogo), 'rgb(236, 239, 241)', 'el texto');
equal(color(stage.querySelector('.buttons')), 'rgb(128, 203, 196)', 'los botones');
```

El ancho, el margen y la sombra son del propio elemento: se cambian con CSS normal. Un hijo con la clase `no-padding` llega hasta los bordes.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrado | Nada | No se ve | `aria-hidden="true"` | Nada |
| Abriéndose | `open()`, `opened` o pulsar lo de `for` | Entra, con su animación | `opened-changed` | — |
| Abierto | Al terminar | Encima de la página | `iron-overlay-opened` | «Diálogo» y su título |
| Modal | `modal` | La página, oscura | `aria-modal="true"` | Lo mismo |
| Cancelado | Escape o pulsar fuera | Se va | `iron-overlay-canceled` y `canceled` | — |
| Cerrado del todo | Al terminar de irse | No se ve | `iron-overlay-closed` | — |

## Accesibilidad

- **Papel.** `dialog`, y `aria-modal` con `modal`.
- **Nombre.** El de su primer encabezado. Sin encabezado, póngale `aria-label`.
- **Foco.** Al abrir va a lo que lleve `autofocus` o, si no hay nada, al propio diálogo. Con `restore-focus-on-close` vuelve al cerrar a donde estaba.
- **Movimiento.** Sin `animation` no hay ninguno.

| Tecla | Qué hace |
| --- | --- |
| Escape | Lo cierra, salvo con `modal` o `no-cancel-on-esc-key`. Antes, lo que haya abierto dentro |
| Tabulador | Con fondo oscuro, da la vuelta dentro |
| Intro o Espacio | Pulsan el botón que tenga el foco |

## Encaja con

- `paper-dialog`: uno abre otro, y al cerrarse el foco vuelve al de fuera. <!-- prueba: un diálogo dentro de otro mide igual, y al cerrarse devuelve el foco al de fuera -->
- `paper-tabs` y `neon-animated-pages`: sin estilos ni clases. <!-- prueba: pestañas y páginas dentro de un diálogo funcionan sin estilos ni clases -->
- `paper-dropdown-menu`: Escape cierra antes el menú. <!-- prueba: en un diálogo, Escape cierra el menú abierto antes que el diálogo -->
- `paper-menu`: igual. <!-- prueba: paper-menu en un diálogo: Escape cierra primero el menú y luego el diálogo -->
- `paper-slider`: ocupa el ancho, con la bola donde empieza el título. <!-- prueba: en un diálogo, el deslizador ocupa el ancho, con la bola donde el título -->
- `iron-collapse`: al desplegarlo, el diálogo crece y se vuelve a centrar. <!-- prueba: en un diálogo, desplegar un pliegue lo agranda y lo recoloca -->
- `paper-toast`: con el aviso encima, el diálogo se sigue cerrando al pulsar fuera. <!-- prueba: un aviso encima no impide cerrar el diálogo pulsando fuera -->
- `paper-listbox`: se puede declarar en una fila sin que la lista lo tome por suyo. <!-- prueba: un diálogo declarado en una fila o entre filas se usa sin tocar la lista -->

Si el contenido puede ser largo, póngalo en un `paper-dialog-scrollable`.

## Dependencias

- `neon-animation`: las animaciones de entrada y salida.
- `paper-dialog-behavior`: el papel, el nombre, `modal`, los botones que lo cierran y el aspecto.

## Diferencias con Polymer

Se ve como `@polymer/paper-dialog` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Abrirlo pedía un script | También con `for` |
| Las animaciones, con nombres de `neon-animation` | También con `animation` |
| Los mixins `--paper-dialog` y `--paper-dialog-title` | CSS normal sobre el elemento y sobre su `h2` |
| El nombre había que ponerlo con `aria-labelledby` | Toma el de su encabezado |
| Si cambiaba el contenido había que avisarle | Se recoloca solo |
| Un aviso encima impedía cerrarlo pulsando fuera | Ya no |

## Limitaciones

- Sale en su sitio de la página. Dentro de algo con `transform` o `overflow: hidden` se recorta: póngalo al final del `body`.
- Lo de `for` tiene que estar en el mismo documento o en el mismo shadow root que él.
- Sin `restore-focus-on-close` el foco no vuelve al cerrar, como en Polymer.

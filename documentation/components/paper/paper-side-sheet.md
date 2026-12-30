Una hoja a un lado de la página, con filtros, detalles o ajustes. Al abrirla estrecha el contenido o, si no hay sitio, sale por encima.

## Demostración

```html playground headline align=start modal back no-close-button --paper-side-sheet-width --paper-side-sheet-background-color --paper-side-sheet-scrim-background
<div style="display: flex; width: 100%; min-height: 280px">
  <div style="flex: 1">
    <paper-button raised id="filtrar">Filtros</paper-button>
    <p>Doce fotos de marzo.</p>
  </div>
  <paper-side-sheet for="filtrar" headline="Filtros" modal-below="840"
    style="--paper-side-sheet-width: 260px">
    <paper-checkbox>Solo favoritas</paper-checkbox>
    <paper-checkbox>Con personas</paper-checkbox>
    <paper-button slot="actions" dialog-confirm>Aplicar</paper-button>
  </paper-side-sheet>
</div>
```

```js check
const hoja = stage.querySelector('paper-side-sheet');
const boton = stage.querySelector('#filtrar');
boton.click();
await settle(hoja);
equal(hoja.opened, true, 'abre');
equal(boton.getAttribute('aria-expanded'), 'true', 'el botón lo dice');
stage.querySelector('[dialog-confirm]').click();
await settle(hoja);
equal(hoja.opened, false, 'su botón la cierra');
```

## Cuándo usarlo

Para lo que acompaña al contenido y conviene ver a la vez: los filtros de una lista, los datos de lo elegido, los ajustes de una vista.

| Si hace falta | Es mejor |
| --- | --- |
| Las secciones de la aplicación | `paper-navigation-drawer` |
| Una decisión antes de seguir | `paper-dialog` |
| Pocas acciones en un teléfono | `paper-bottom-sheet` |
| Desplegar un detalle en su sitio | `paper-expansion-panel` |

## Uso básico

Va en una fila flex, al lado del contenido. `for` es el `id` de lo que la abre y la cierra.

```html demo
<div style="display: flex; min-height: 160px">
  <div style="flex: 1"><paper-button id="datos">Datos</paper-button></div>
  <paper-side-sheet for="datos" headline="Datos" modal-below="840"
    style="--paper-side-sheet-width: 240px">
    <p>Hecha el 3 de marzo.</p>
  </paper-side-sheet>
</div>

<script type="module">
  import '@peipers/paper-side-sheet';
  import '@peipers/paper-button';
</script>
```

```js check
const hoja = stage.querySelector('paper-side-sheet');
stage.querySelector('#datos').click();
equal(hoja.opened, true, 'abre');
stage.querySelector('#datos').click();
equal(hoja.opened, false, 'y cierra');
```

## Ejemplos

### Siempre por encima

Con `modal` tapa la página con una capa. Se cierra con ella, con Escape o con sus botones, y puede ir en cualquier sitio del documento.

```html demo
<paper-button id="ajustes">Ajustes</paper-button>

<paper-side-sheet for="ajustes" headline="Ajustes" modal
  style="--paper-side-sheet-width: 300px">
  <paper-toggle-button>Avisos</paper-toggle-button>
  <paper-button slot="actions" dialog-dismiss>Cancelar</paper-button>
  <paper-button slot="actions" dialog-confirm>Guardar</paper-button>
</paper-side-sheet>
```

```js check
const hoja = stage.querySelector('paper-side-sheet');
const boton = stage.querySelector('#ajustes');
boton.focus();
boton.click();
await until(() => document.activeElement === stage.querySelector('paper-toggle-button'), 'el foco entra');
key(document.activeElement, 'keydown', 'Escape');
await until(() => !hoja.opened && document.activeElement === boton, 'y vuelve');
```

### Con un paso atrás

`back` pone un botón de volver, que solo avisa: qué se enseña lo decide la página.

```html demo
<paper-button id="cuenta">Cuenta</paper-button>

<paper-side-sheet id="pasos" for="cuenta" headline="Cuenta" modal
  style="--paper-side-sheet-width: 300px">
  <paper-button id="clave">Cambiar la clave</paper-button>
</paper-side-sheet>

<script type="module">
  const pasos = document.getElementById('pasos');
  const clave = document.getElementById('clave');
  const go = (inside) => {
    pasos.back = inside;
    pasos.headline = inside ? 'Clave' : 'Cuenta';
    clave.hidden = inside;
  };
  clave.addEventListener('click', () => go(true));
  pasos.addEventListener('side-sheet-back', () => go(false));
</script>
```

```js check
const hoja = stage.querySelector('paper-side-sheet');
hoja.open();
await settle(hoja);
stage.querySelector('#clave').click();
await settle(hoja);
const volver = hoja.shadowRoot.querySelector('[icon="paper-side-sheet:arrow-back"]');
equal(hoja.headline, 'Clave', 'dentro');
volver.click();
await settle(hoja);
equal(hoja.headline, 'Cuenta', 'de vuelta');
equal(hoja.opened, true, 'sigue abierta');
hoja.close();
await settle(hoja);
```

### En el otro lado

`align="start"` la lleva al principio: a la izquierda, o a la derecha en los idiomas que se leen al revés. Si no es modal, póngala también antes del contenido.

```html demo
<paper-button id="capas">Capas</paper-button>

<paper-side-sheet for="capas" headline="Capas" align="start" modal
  style="--paper-side-sheet-width: 260px">
  <paper-checkbox checked>Calles</paper-checkbox>
  <paper-checkbox>Relieve</paper-checkbox>
</paper-side-sheet>
```

```js check
const hoja = stage.querySelector('paper-side-sheet');
const dentro = hoja.shadowRoot.querySelector('#sheet');
hoja.open();
await settle(hoja);
await until(() => Math.round(dentro.getBoundingClientRect().left) === 0, 'a la izquierda');
hoja.close();
await settle(hoja);
```

## Anatomía

```html anatomy
<paper-side-sheet opened back headline="Filtros"
  style="--paper-side-sheet-width: 240px; height: 240px">
  <p>Doce fotos de marzo.</p>
  <paper-button slot="actions" dialog-confirm>Aplicar</paper-button>
</paper-side-sheet>
```

1. **Volver** (`[icon$=arrow-back]`, arriba): con `back`.
2. **Titular** (`h2`, arriba): el de `headline`. Es también el nombre de la hoja.
3. **Cerrar** (`#close`, arriba): `no-close-button` lo quita.
4. **Contenido** (`::part(content)`, izquierda): se desplaza por dentro si no cabe.
5. **Acciones** (`::part(actions)`, abajo): lo de `slot="actions"`, bajo una línea. Sin nada, no ocupa.

## Estructura interna

```html structure
<div id="sheet" part="sheet" role="complementary"
  aria-labelledby="headline">
  <header part="header" class="…">
    <!-- con back -->
    <paper-icon-button icon="paper-side-sheet:arrow-back" aria-label="…">
    </paper-icon-button>
    <h2 id="headline"><slot name="headline"></slot></h2>
    <paper-icon-button id="close" icon="paper-side-sheet:close" aria-label="…">
    </paper-icon-button>
  </header>
  <div id="content" part="content"><slot></slot></div>
  <footer part="actions" class="…"><slot name="actions"></slot></footer>
</div>
```

Si es modal, delante va la capa, un `div` con la parte `scrim`, y la hoja pasa a tener el papel `dialog`.

## Estilos internos

La hoja mide siempre lo mismo; lo que crece y se encoge es el elemento, que la recorta:

<!-- css :host { width, overflow, transition } -->

<!-- css #sheet -->

## Personalización

```html demo
<style>
  .papel {
    color-scheme: light;
    --paper-side-sheet-width: 240px;
    --paper-side-sheet-background-color: #eceff1;
  }
  .papel::part(header) { border-bottom: 1px solid rgba(0, 0, 0, 0.12); }
</style>

<div style="display: flex; min-height: 160px">
  <div style="flex: 1">Contenido</div>
  <paper-side-sheet class="papel" headline="Notas" opened>
    <p>Dos notas.</p>
  </paper-side-sheet>
</div>
```

```js check
const hoja = stage.querySelector('paper-side-sheet');
await settle(hoja);
const dentro = hoja.shadowRoot.querySelector('#sheet');
equal(dentro.offsetWidth, 240, 'el ancho');
equal(getComputedStyle(dentro).backgroundColor, 'rgb(236, 239, 241)', 'el fondo');
```

Si es modal, también `--paper-side-sheet-scrim-background`, la capa, y `--paper-side-sheet-z-index`.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrada | Nada | No ocupa sitio | El contenido, con `inert` | Nada |
| Abierta | `opened`, `open()` o lo de `for` | El contenido de al lado se estrecha | `opened-changed` | El botón, desplegado |
| Abierta y modal | `modal`, o ventana estrecha con `modal-below` | Sale por encima, con una capa | `isModal` | «Diálogo» y su titular |
| Con paso atrás | `back` | Un botón delante del titular | `side-sheet-back` | «Volver» |

## Accesibilidad

- **Papel.** Si no es modal, `complementary`: se llega a ella como a una región más. Modal, `dialog` con `aria-modal`.
- **Nombre.** Su titular. Sin él, póngale `aria-label`.
- **Quién la abre.** Lo de `for` lleva `aria-expanded`.
- **Foco.** Modal, entra al abrirla. Si no, se queda donde estaba. En los dos casos, si se cierra con el foco dentro, vuelve a quien la abrió.
- **Movimiento.** Si la persona pide menos movimiento, sale de golpe.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Recorre lo suyo. Si es modal, da la vuelta dentro |
| Escape | Si es modal, la cierra |
| Arriba y Abajo | Desplazan el contenido, si dentro no hay nada que enfocar |

Los botones se llaman «Cerrar» y «Volver»; en otro idioma, `close-label` y `back-label`.

## Encaja con

- `paper-dialog`: abierta dentro, Escape la cierra a ella y no al diálogo. <!-- prueba: paper-side-sheet en un diálogo: abrirla modal y cerrarla con Escape no cierra el diálogo -->
- `paper-input`: con uno al final, el tabulador no se sale de la hoja modal. <!-- prueba: modal: Tab no sale desde un paper-input al final -->
- Un botón que llega después, o se cambia por otro con el mismo `id`: lo encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-side-sheet, for -->

## Dependencias

- `iron-behaviors`: encontrar por su `id` al que la abre.
- `iron-icon`: pintar el aspa y la flecha.
- `iron-icons`: guardarlos como un juego de iconos.
- `iron-overlay-behavior`: el turno de Escape entre lo que esté abierto, y que el tabulador no salga.
- `paper-icon-button`: los botones de volver y de cerrar.
- `paper-styles`: la letra y el borde con los colores forzados del sistema.

## Limitaciones

- Si no es modal necesita un padre con `display: flex`. En otro sitio no estrecha nada.
- `modal-below` mira el ancho de la ventana, no el de lo que la contiene.
- Mide lo que mida la fila. Para que llegue abajo del todo, dele alto a la fila.
- `opened-changed` no burbujea: escúchelo en la propia hoja.

Una hoja que sube desde abajo con unas pocas acciones o un contenido corto. En un teléfono queda al alcance del pulgar.

## Demostración

```html playground modal no-backdrop no-animation --paper-bottom-sheet-background-color --paper-dialog-color --paper-bottom-sheet-max-width --paper-bottom-sheet-max-height --paper-bottom-sheet-radius
<paper-button raised id="compartir">Compartir</paper-button>

<paper-bottom-sheet for="compartir" aria-label="Compartir">
  <paper-listbox aria-label="Compartir">
    <paper-icon-item dialog-confirm value="correo">
      <iron-icon icon="mail" slot="item-icon"></iron-icon>Enviar por correo
    </paper-icon-item>
    <paper-icon-item dialog-confirm value="enlace">
      <iron-icon icon="link" slot="item-icon"></iron-icon>Copiar el enlace
    </paper-icon-item>
  </paper-listbox>
</paper-bottom-sheet>
```

```js check
const hoja = stage.querySelector('paper-bottom-sheet');
stage.querySelector('#compartir').click();
await until(() => hoja.contains(document.activeElement), 'abre');
stage.querySelector('[value=enlace]').click();
await until(() => getComputedStyle(hoja).display === 'none', 'cierra');
equal(hoja.closingReason.value, 'enlace', 'lo elegido');
```

## Cuándo usarlo

Para elegir una acción sobre algo, sobre todo en pantallas pequeñas.

| Si hace falta | Es mejor |
| --- | --- |
| Lo mismo en una pantalla grande, junto a un botón | `paper-menu` |
| Confirmar o pedir un dato | `paper-dialog` |
| Filtros o detalles al lado del contenido | `paper-side-sheet` |
| Una acción después de hacer algo | `paper-snackbar` |

## Uso básico

Lo que lleva `dialog-confirm` la cierra al pulsarlo.

```html demo
<paper-button id="mas">Más acciones</paper-button>

<paper-bottom-sheet for="mas" aria-label="Más acciones">
  <paper-listbox aria-label="Más acciones">
    <paper-item dialog-confirm>Cambiar el nombre</paper-item>
    <paper-item dialog-confirm>Mover</paper-item>
  </paper-listbox>
</paper-bottom-sheet>

<script type="module">
  import '@peipers/paper-bottom-sheet';
  import '@peipers/paper-button';
  import '@peipers/paper-item';
  import '@peipers/paper-listbox';
</script>
```

```js check
const hoja = stage.querySelector('paper-bottom-sheet');
stage.querySelector('#mas').click();
await until(() => hoja.offsetHeight > 0, 'abre');
stage.querySelector('paper-item').click();
await until(() => !hoja.opened, 'cierra');
```

## Ejemplos

### Saber qué se eligió

`closingReason.value` es el `value` de lo pulsado; si no tiene, su `id` o su texto. Llega en `iron-overlay-closed`.

```html demo
<paper-button id="ordenar">Ordenar</paper-button>
<span id="orden" role="status"></span>

<paper-bottom-sheet id="ordenes" for="ordenar" aria-label="Ordenar">
  <paper-listbox aria-label="Ordenar">
    <paper-item dialog-confirm value="fecha">Por fecha</paper-item>
    <paper-item dialog-confirm value="nombre">Por nombre</paper-item>
  </paper-listbox>
</paper-bottom-sheet>

<script type="module">
  const orden = document.getElementById('orden');
  document.getElementById('ordenes').addEventListener('iron-overlay-closed', (event) => {
    const { value, canceled } = event.detail;
    if (!canceled) orden.textContent = `Por ${value}`;
  });
</script>
```

```js check
const hoja = stage.querySelector('paper-bottom-sheet');
stage.querySelector('#ordenar').click();
await until(() => hoja.offsetHeight > 0, 'abre');
stage.querySelector('[value=nombre]').click();
await until(() => stage.querySelector('#orden').textContent === 'Por nombre', 'lo elegido');
```

### Con título y botones

Como en `paper-dialog`: un `h2`, el contenido y un elemento con la clase `buttons`.

```html demo
<paper-button id="precio">Precio</paper-button>

<paper-bottom-sheet for="precio">
  <h2>Precio máximo</h2>
  <paper-slider aria-label="Precio máximo" value="40" pin></paper-slider>
  <div class="buttons">
    <paper-button dialog-dismiss>Cancelar</paper-button>
    <paper-button dialog-confirm>Aplicar</paper-button>
  </div>
</paper-bottom-sheet>
```

```js check
const hoja = stage.querySelector('paper-bottom-sheet');
stage.querySelector('#precio').click();
await until(() => hoja.offsetHeight > 0, 'abre');
equal(hoja.getAttribute('aria-labelledby'), hoja.querySelector('h2').id, 'el título la nombra');
stage.querySelector('[dialog-dismiss]').click();
await until(() => !hoja.opened, 'cierra');
```

### Cerrarla con un resultado propio

`dismiss()` la cierra y deja lo que se le dé en `closingReason.value`: también un objeto.

```html demo
<paper-button id="etiqueta">Poner una etiqueta</paper-button>
<span id="puesta" role="status"></span>

<paper-bottom-sheet id="etiquetas" for="etiqueta">
  <h2>Etiqueta</h2>
  <paper-input label="Nombre" autofocus></paper-input>
  <div class="buttons"><paper-button id="poner">Poner</paper-button></div>
</paper-bottom-sheet>

<script type="module">
  const etiquetas = document.getElementById('etiquetas');
  document.getElementById('poner').addEventListener('click', () => {
    etiquetas.dismiss({ name: etiquetas.querySelector('paper-input').value });
  });
  etiquetas.addEventListener('iron-overlay-closed', (event) => {
    const { value } = event.detail;
    if (value) document.getElementById('puesta').textContent = value.name;
  });
</script>
```

```js check
const hoja = stage.querySelector('paper-bottom-sheet');
stage.querySelector('#etiqueta').click();
await until(() => hoja.contains(document.activeElement), 'abre');
type(stage.querySelector('paper-input'), 'Viaje');
stage.querySelector('#poner').click();
await until(() => stage.querySelector('#puesta').textContent === 'Viaje', 'el resultado');
```

## Anatomía

En una tarjeta que hace de ventana.

```html anatomy
<paper-card style="width: 250px; height: 200px; contain: layout">
  <paper-bottom-sheet no-backdrop no-animation>
    <h2>Compartir</h2>
    <paper-listbox aria-label="Compartir">
      <paper-item dialog-confirm>Copiar el enlace</paper-item>
    </paper-listbox>
  </paper-bottom-sheet>
</paper-card>
```

```js anatomy
document.querySelector('paper-bottom-sheet').open();
```

1. **Hoja** (`paper-bottom-sheet`, arriba): pegada abajo, de 640 px de ancho como mucho.
2. **Título** (`h2`, izquierda): como en `paper-dialog`. Se puede quitar.
3. **Opciones** (`paper-listbox`, derecha): una lista va a todo el ancho, sin márgenes.

Detrás sale un fondo oscuro, que aquí se ha quitado.

## Estructura interna

```html structure paper-bottom-sheet
<slot></slot>
```

## Estilos internos

Los de `paper-dialog`, y encima estos:

<!-- css paper-bottom-sheet :host { position, width, max-width, max-height, overflow-y, border-radius } -->

## Personalización

```html demo
<style>
  .propia {
    --paper-bottom-sheet-max-width: 360px;
    --paper-bottom-sheet-background-color: #e8eaf6;
    --paper-bottom-sheet-radius: 0;
  }
</style>

<paper-button id="propia-abrir">Con otro aspecto</paper-button>
<paper-bottom-sheet class="propia" for="propia-abrir">
  <h2>Más estrecha</h2>
  <p>Y con las esquinas rectas.</p>
</paper-bottom-sheet>
```

```js check
const hoja = stage.querySelector('paper-bottom-sheet');
stage.querySelector('#propia-abrir').click();
await until(() => hoja.offsetWidth === 360, 'el ancho');
equal(getComputedStyle(hoja).borderRadius, '0px', 'las esquinas');
equal(getComputedStyle(hoja).backgroundColor, 'rgb(232, 234, 246)', 'el fondo');
hoja.close();
```

El color del texto y el de los botones son los de `paper-dialog`: `--paper-dialog-color` y `--paper-dialog-button-color`.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrada | Nada | No se ve | `aria-hidden="true"` | Nada |
| Abriéndose | `open()`, `opened` o pulsar lo de `for` | Sube, y la página se oscurece | `opened-changed` | — |
| Abierta | Al terminar | Pegada abajo | `iron-overlay-opened` | «Diálogo» y su nombre |
| Obligatoria | `modal` | Lo mismo | Ni Escape ni pulsar fuera la cierran | Lo mismo |
| Cerrada del todo | Elegir, Escape o pulsar fuera | Baja y se va | `iron-overlay-closed`, con `value` | — |

## Accesibilidad

- **Papel.** `dialog`.
- **Nombre.** El de su encabezado. Sin él, póngale `aria-label`.
- **Foco.** Entra al abrirla y vuelve al cerrarla a donde estaba; `no-restore-focus` lo evita.
- **Movimiento.** Si la persona pide menos movimiento, aparece sin deslizarse. `no-animation` lo quita siempre.

| Tecla | Qué hace |
| --- | --- |
| Escape | La cierra, salvo con `modal` |
| Tabulador | Da la vuelta dentro |
| Arriba y Abajo | Recorren la lista, o desplazan la hoja si no hay nada que enfocar |

## Encaja con

- `paper-listbox`: sus filas van de lado a lado y cierran la hoja con su valor. <!-- prueba: la lista va a todo el ancho; el título y los botones como en paper-dialog -->
- `paper-listbox`, con la hoja declarada dentro: no cuenta como una fila. <!-- prueba: paper-bottom-sheet: dentro de una lista no es una fila; sus opciones cierran con su valor -->
- `paper-timepicker`: su lista de horas se abre por delante. <!-- prueba: paper-bottom-sheet con un selector de hora: la lista de horas se abre delante de la hoja -->

## Dependencias

- `iron-overlay-behavior`: poder llegar a la hoja con el teclado si no cabe.
- `paper-dialog`: todo lo demás, del que hereda.
- `paper-dialog-behavior`: el aspecto.

## Limitaciones

- No se arrastra con el dedo para cerrarla.
- No pasa del 80 % del alto; lo demás se desplaza dentro.
- Siempre va abajo: las propiedades de alineación de `paper-dialog` no hacen nada aquí.

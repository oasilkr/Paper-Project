Un aviso con una acción, como «Deshacer», y un botón para cerrarlo. Si salen varios, esperan su turno.

## Demostración

```html playground text action closeable duration horizontal-align=center|right vertical-align=top|middle --paper-snackbar-background --paper-snackbar-color --paper-snackbar-action-color
<paper-button raised id="archivar">Archivar</paper-button>
<span id="estado" role="status"></span>

<paper-snackbar id="archivado" text="Mensaje archivado" action="Deshacer" closeable>
</paper-snackbar>

<script type="module">
  const estado = document.getElementById('estado');
  const archivado = document.getElementById('archivado');
  document.getElementById('archivar').addEventListener('click', () => {
    estado.textContent = 'Archivado';
    archivado.show();
  });
  archivado.addEventListener('snackbar-action', () => {
    estado.textContent = 'En la bandeja';
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-snackbar');
stage.querySelector('#archivar').click();
await until(() => getComputedStyle(aviso).opacity === '1', 'sale');
aviso.shadowRoot.querySelector('[part=action]').click();
equal(stage.querySelector('#estado').textContent, 'En la bandeja', 'la acción');
await until(() => getComputedStyle(aviso).display === 'none', 'y se cierra');
```

## Cuándo usarlo

Cuando algo ya está hecho y se puede deshacer, reintentar o ver. Es mejor que preguntar antes con un diálogo: quien no se equivoca no pierde tiempo.

| Si hace falta | Es mejor |
| --- | --- |
| Solo decirlo | `paper-toast` |
| Una respuesta antes de hacerlo | `paper-dialog` |
| Más de una acción | `paper-bottom-sheet` |

## Uso básico

```html demo
<paper-button id="quitar">Quitar de la lista</paper-button>
<paper-snackbar id="quitado" text="Quitado" action="Deshacer"></paper-snackbar>

<script type="module">
  import '@peipers/paper-snackbar';
  import '@peipers/paper-button';

  document.getElementById('quitar').addEventListener('click', () => {
    document.getElementById('quitado').show();
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-snackbar');
stage.querySelector('#quitar').click();
await until(() => aviso.opened, 'sale');
aviso.hide();
await until(() => getComputedStyle(aviso).display === 'none', 'se va');
```

## Ejemplos

### Varios seguidos

El que llega con otro a la vista espera a que se cierre. No hay que llevar la cuenta.

```html demo
<paper-button id="lanzar">Subir dos fotos</paper-button>
<paper-snackbar id="primera" text="Primera foto, subida" duration="1500"></paper-snackbar>
<paper-snackbar id="segunda" text="Segunda foto, subida" duration="1500"></paper-snackbar>

<script type="module">
  document.getElementById('lanzar').addEventListener('click', () => {
    document.getElementById('primera').show();
    document.getElementById('segunda').show();
  });
</script>
```

```js check
const [primera, segunda] = stage.querySelectorAll('paper-snackbar');
stage.querySelector('#lanzar').click();
await until(() => getComputedStyle(primera).opacity === '1', 'la primera');
equal(segunda.opened, false, 'la segunda espera');
primera.hide();
await until(() => segunda.opened, 'y sale después');
segunda.hide();
await until(() => getComputedStyle(segunda).display === 'none', 'se va');
```

### Hasta que se conteste

Con `duration="0"` se queda. Póngale entonces una acción o `closeable`, para que se pueda quitar.

```html demo
<paper-button id="caer">Perder la conexión</paper-button>
<paper-snackbar id="caida" text="Sin conexión" action="Reintentar" closeable duration="0">
</paper-snackbar>

<script type="module">
  document.getElementById('caer').addEventListener('click', () => {
    document.getElementById('caida').show();
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-snackbar');
stage.querySelector('#caer').click();
await until(() => getComputedStyle(aviso).opacity === '1', 'sale');
aviso.shadowRoot.querySelector('[part=close]').click();
await until(() => getComputedStyle(aviso).display === 'none', 'se cierra');
```

### Uno para todos

`show()` admite el texto, o un objeto con lo que cambia.

```html demo
<paper-button id="fijar">Fijar</paper-button>
<paper-button id="silenciar">Silenciar</paper-button>
<paper-snackbar id="uno"></paper-snackbar>

<script type="module">
  const uno = document.getElementById('uno');
  document.getElementById('fijar').addEventListener('click', () => {
    uno.show({ text: 'Conversación fijada', action: 'Quitar' });
  });
  document.getElementById('silenciar').addEventListener('click', () => {
    uno.show({ text: 'Conversación en silencio', action: 'Deshacer' });
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-snackbar');
stage.querySelector('#fijar').click();
await settle(aviso);
equal(aviso.shadowRoot.querySelector('[part=action]').textContent, 'Quitar', 'la acción');
stage.querySelector('#silenciar').click();
await settle(aviso);
equal(aviso.text, 'Conversación en silencio', 'el mismo, con otro texto');
aviso.hide();
await until(() => getComputedStyle(aviso).display === 'none', 'se va');
```

## Anatomía

En una tarjeta que hace de ventana, y más estrecho de lo normal.

```html anatomy
<paper-card style="width: 270px; height: 112px">
  <paper-snackbar text="Archivado" action="Deshacer" closeable duration="0"
    style="min-width: 0; width: 246px"></paper-snackbar>
</paper-card>
```

```js anatomy
const aviso = document.querySelector('paper-snackbar');
aviso.fitInto = document.querySelector('paper-card');
aviso.show();
```

1. **Texto** (`::part(label)`, arriba): lo de `text`. Si es largo, pasa de renglón.
2. **Acción** (`::part(action)`, arriba): un `paper-button`, con `action`.
3. **Cerrar** (`::part(close)`, arriba): un `paper-icon-button`, con `closeable`.
4. **Aviso** (`paper-snackbar`, abajo): de 344 px de ancho como poco, si la ventana los tiene.

## Estructura interna

```html structure paper-snackbar
<span id="label" part="label">…</span>
<slot></slot>
<paper-button part="action">…</paper-button>
<paper-icon-button part="close" icon="paper-snackbar:close" aria-label="…">
</paper-icon-button>
```

Los dos botones están solo si se piden.

## Estilos internos

Los de `paper-toast`, y encima estos:

<!-- css paper-snackbar #label -->

<!-- css paper-snackbar paper-button -->

## Personalización

```html demo
<style>
  .propio {
    --paper-snackbar-background: #004d40;
    --paper-snackbar-color: #e0f2f1;
    --paper-snackbar-action-color: #ffd54f;
  }
</style>

<paper-button id="propio-abrir">Con otros colores</paper-button>
<paper-snackbar id="propio" class="propio" text="Ruta guardada" action="Ver" closeable>
</paper-snackbar>

<script type="module">
  document.getElementById('propio-abrir').addEventListener('click', () => {
    document.getElementById('propio').show();
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-snackbar');
await settle(aviso);
const color = (name) => getComputedStyle(aviso.shadowRoot.querySelector(`[part=${name}]`)).color;
equal(getComputedStyle(aviso).backgroundColor, 'rgb(0, 77, 64)', 'el fondo');
equal(color('action'), 'rgb(255, 213, 79)', 'la acción');
equal(color('close'), 'rgb(224, 242, 241)', 'el de cerrar');
```

Las variables de `paper-toast` no le cambian el color: tiene las suyas. Sus clases `fit-bottom` y `capsule` sí valen.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Oculto | Nada | No se ve | — | Nada |
| En espera | `show()` con otro a la vista | Nada todavía | `PaperSnackbar.pending` cuenta los que hay | Nada |
| A la vista | Le toca | Sube y aparece | `opened-changed`, `iron-announce` | Su texto |
| Parado | El puntero encima o el foco dentro | Nada: no se va | — | — |
| Contestado | Pulsar la acción | Se va | `snackbar-action` | — |
| Yéndose | El plazo, el botón de cerrar o Escape | Baja y se desvanece | `iron-overlay-closed` | — |

## Accesibilidad

- **Se lee solo.** Su texto se dice sin mover el foco. El de la acción no: escríbalo de modo que se entienda al llegar a él.
- **Tiempo.** Con el puntero encima o el foco dentro no se va.
- **Foco.** Al pulsar la acción o el botón de cerrar vuelve a donde estaba.
- **Nombre.** El botón de cerrar se llama «Cerrar»; en otro idioma, `close-label`.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega a la acción y al botón de cerrar |
| Escape | Lo cierra, sin hacer la acción |

La acción tiene que poder hacerse también de otra forma: a los cuatro segundos ya no está.

## Encaja con

- `paper-dialog`: sale por encima y se va sin cerrarlo. <!-- prueba: paper-snackbar con un diálogo abierto: sale y se va sin cerrar el diálogo -->

## Dependencias

- `iron-icon`: pintar el aspa.
- `iron-icons`: guardarla como un juego de iconos.
- `paper-button`: la acción.
- `paper-icon-button`: el botón de cerrar.
- `paper-toast`: el aviso, del que hereda.

## Limitaciones

- La cola es de los `paper-snackbar` de la página. Un `paper-toast` no espera: cierra al que haya.
- Una sola acción.
- Al esperar, `show()` otra vez no lo pone dos veces: cambia lo que dirá cuando salga.

Lleva la cuenta de cuál de sus hijos está elegido. No tiene aspecto: marca al elegido, y el CSS lo ponen usted o los hijos.

## Demostración

```html playground multi selected fallback-selection
<iron-selector id="talla" selected="1">
  <paper-chip clickable>S</paper-chip>
  <paper-chip clickable>M</paper-chip>
  <paper-chip clickable>L</paper-chip>
</iron-selector>
```

## Cuándo usarlo

| Si se elige entre | Es mejor |
| --- | --- |
| Filas de una lista | `paper-listbox` |
| Dos o tres opciones de un campo | `paper-segmented-button` o `paper-radio-group` |
| Vistas | `paper-tabs`, con `iron-pages` |
| Cosas de otra forma: tarjetas, fotos, colores | `iron-selector` |
| Miles de cosas | `iron-list` |

## Uso básico

```html demo
<iron-selector id="planes" attr-for-selected="name" selected="mes">
  <paper-card name="mes" tabindex="0"><div class="card-content">Al mes</div></paper-card>
  <paper-card name="ano" tabindex="0"><div class="card-content">Al año</div></paper-card>
</iron-selector>

<style>
  #planes .iron-selected { box-shadow: 0 0 0 2px #3f51b5; }
</style>

<script type="module">
  import '@peipers/iron-selector';
  import '@peipers/paper-card';
</script>
```

```js check
const planes = stage.querySelector('iron-selector');
const [mes, ano] = planes.children;
equal(planes.selectedItem, mes, 'el de partida');
ano.click();
equal(planes.selected, 'ano', 'el pulsado');
equal(ano.matches('.iron-selected') && !mes.matches('.iron-selected'), true, 'la marca');
```

`selected` es el puesto, desde 0. Con `attr-for-selected` es el valor de ese atributo, que no cambia si se reordenan.

## Ejemplos

### Varios a la vez

Con `multi`, cada pulsación pone o quita. Los elegidos están en `selectedValues`.

```html demo
<iron-selector id="dias" multi attr-for-selected="value" selected-values='["lu"]'>
  <paper-chip clickable value="lu">Lunes</paper-chip>
  <paper-chip clickable value="mi">Miércoles</paper-chip>
  <paper-chip clickable value="vi">Viernes</paper-chip>
</iron-selector>
<p id="elegidos">lu</p>

<script type="module">
  const dias = document.getElementById('dias');
  dias.addEventListener('selected-values-changed', (event) => {
    const dice = event.detail.value.join(', ') || 'Ninguno';
    document.getElementById('elegidos').textContent = dice;
  });
</script>
```

```js check
const dias = stage.querySelector('iron-selector');
const dice = () => stage.querySelector('p').textContent;
dias.children[2].click();
await until(() => dice() === 'lu, vi', 'se añade');
dias.children[0].click();
await until(() => dice() === 'vi', 'y se quita');
```

### Impedir una elección

`iron-activate` llega antes de elegir. Si se cancela, todo sigue igual.

```html demo
<iron-selector id="asientos" selected="0">
  <paper-chip clickable>12A</paper-chip>
  <paper-chip clickable class="ocupado">12B</paper-chip>
  <paper-chip clickable>12C</paper-chip>
</iron-selector>

<style>
  .ocupado { text-decoration: line-through; }
</style>

<script type="module">
  const asientos = document.getElementById('asientos');
  asientos.addEventListener('iron-activate', (event) => {
    if (event.detail.item.matches('.ocupado')) event.preventDefault();
  });
</script>
```

```js check
const asientos = stage.querySelector('iron-selector');
asientos.children[1].click();
equal(asientos.selectedItem, asientos.children[0], 'el ocupado, no');
asientos.children[2].click();
equal(asientos.selected, 2, 'el libre, sí');
```

### Con otra marca, y desde un botón

`selected-attribute` pone un atributo al elegido, además de la clase. `selectNext()` y `selectPrevious()` pasan de uno a otro, y dan la vuelta.

```html demo
<iron-selector id="fotos" selected="0" selected-attribute="activa">
  <iron-icon icon="image:filter-1"></iron-icon>
  <iron-icon icon="image:filter-2"></iron-icon>
  <iron-icon icon="image:filter-3"></iron-icon>
</iron-selector>
<paper-button id="otra" raised>Siguiente</paper-button>

<style>
  #fotos > [activa] { color: #ff4081; }
</style>

<script type="module">
  import '@peipers/iron-icon';
  import '@peipers/iron-icons/image-icons.js';

  document.getElementById('otra').addEventListener('click', () => {
    document.getElementById('fotos').selectNext();
  });
</script>
```

```js check
const fotos = stage.querySelector('iron-selector');
const boton = stage.querySelector('paper-button');
boton.click();
equal(fotos.children[1].hasAttribute('activa'), true, 'la segunda');
boton.click();
boton.click();
equal(fotos.children[0].hasAttribute('activa'), true, 'y da la vuelta');
```

## Anatomía

```html anatomy
<iron-selector selected="1" style="padding: 8px; outline: 1px dashed #9e9e9e">
  <paper-chip clickable>S</paper-chip>
  <paper-chip clickable>M</paper-chip>
</iron-selector>
```

1. **Selector** (`:host`, izquierda): no se ve; aquí lleva una línea para señalarlo.
2. **Elegido** (`.iron-selected`, derecha): lleva la clase de `selected-class`. Un `paper-chip` la conoce y se pinta más oscuro.

## Estructura interna

```html structure
<slot></slot>
```

## Estilos internos

No lleva CSS propio. Se coloca como un `<span>`; si hace falta otra cosa, dele usted el `display`.

## Personalización

El aspecto del elegido es el de la clase `iron-selected`, o la que diga `selected-class`:

```html demo
<iron-selector selected="0" selected-class="mio">
  <paper-button>Lista</paper-button>
  <paper-button>Mapa</paper-button>
</iron-selector>

<style>
  .mio { background: #c5cae9; color: #212121; }
</style>
```

```js check
const [lista, mapa] = stage.querySelectorAll('paper-button');
mapa.click();
equal(getComputedStyle(mapa).backgroundColor, 'rgb(197, 202, 233)', 'el elegido');
equal(lista.matches('.mio'), false, 'el otro, no');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Sin elegir | Nada, o un valor que no es de ninguno | Nada | `selectedItem` es `null` | Nada |
| A punto de elegir | Pulsar un hijo | Nada | `iron-activate` | Nada |
| Elegido | Pulsar, `selected` o `select()` | Lo que diga su clase | `iron-select` y `selected-changed` | Lo que diga usted |
| Ya no elegido | Elegir otro, o el mismo con `multi` | Pierde la clase | `iron-deselect` | Lo que diga usted |

## Accesibilidad

- **Papel.** No pone ninguno, ni dice cuál está elegido. Para una lista use `paper-listbox`, que lo hace todo; si no, ponga `role` en el selector y `aria-selected` o `aria-current` en los hijos.
- **Teclado.** Elige con el evento de `activate-event`, que de serie es `click`. Con hijos que ya son botones, Intro y Espacio funcionan. No mueve el foco con las flechas.
- **Foco.** Un hijo que no sea un control necesita `tabindex="0"`.

## Encaja con

- `paper-chip`: se pinta de elegida. <!-- prueba: icon, avatar y elegida (selected o dentro de un iron-selector) -->

## Dependencias

- `iron-behaviors`: no elegir por lo que se pulsa en un botón de dentro.

## Diferencias con Polymer

Hace lo de `@polymer/iron-selector` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Pulsar un botón dentro de un hijo lo elegía | Si va en `slot="item-action"`, no |
| Un diálogo o un aviso entre los hijos contaba como uno más | No cuenta |
| `Polymer.IronSelectableBehavior` | La clase `IronSelectableElement` |

## Limitaciones

- Los elementos son sus hijos directos, o los que lleguen por un `slot`.
- `selected` escrito en el HTML es un texto, `"1"`; al pulsar es un número, `1`. Para comparar use `selectedItem`, o `attr-for-selected`.
- `selectedValues` se cambia entero: añadir a la lista que ya hay no se nota.

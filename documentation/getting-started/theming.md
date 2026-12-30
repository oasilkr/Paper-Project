# Los colores de su aplicación

Los componentes toman sus colores de unas pocas variables de CSS. Se ponen una vez, y cambian todos.

## Cambiarlos

De serie, Paper es índigo con el rosa para lo que llama la atención. En la hoja de estilos de su página:

```css
html {
  --primary-color: #00796b;
  --paper-indigo-500: #00796b;
  --accent-color: #c2410c;
}
```

Son dos variables para el color principal porque unos componentes leen una y otros la otra, como en Polymer: los deslizadores, las barras de progreso y las pestañas usan `--paper-indigo-500`. Póngalas siempre juntas.

| Variable | Qué cambia |
| --- | --- |
| `--primary-color` y `--paper-indigo-500` | Lo elegido, lo marcado, el campo con el foco, las barras |
| `--accent-color` | El botón flotante, las insignias |
| `--error-color` | Lo que no vale |
| `--primary-text-color`, `--secondary-text-color` | Los textos |
| `--primary-background-color` | El fondo de tarjetas, listas, menús y diálogos |
| `--divider-color` | Las líneas |

La lista completa está en [Las variables del tema](../foundations/design-tokens.md).

## Pruébelo

Elija un color para cada cosa:

```html demo
<div id="muestrario">
  <p>
    <paper-swatch-picker data-variable="--primary-color --paper-indigo-500"
      color="#00796b" label="Color principal">
    </paper-swatch-picker>
    Principal
    <paper-swatch-picker data-variable="--accent-color"
      color="#c2410c" label="Color que llama la atención">
    </paper-swatch-picker>
    Llamativo
  </p>
  <paper-checkbox checked>Con factura</paper-checkbox>
  <paper-toggle-button checked>Avisar</paper-toggle-button>
  <paper-slider value="60" aria-label="Cajas"></paper-slider>
  <paper-fab icon="add" aria-label="Añadir"></paper-fab>
</div>

<script type="module">
  import '@peipers/paper-swatch-picker';

  const muestrario = document.getElementById('muestrario');
  for (const selector of muestrario.querySelectorAll('paper-swatch-picker')) {
    const poner = () => {
      for (const variable of selector.dataset.variable.split(' ')) {
        muestrario.style.setProperty(variable, selector.color);
      }
    };
    selector.addEventListener('color-changed', poner);
    poner();
  }
</script>
```

```js check
const zona = stage.querySelector('#muestrario');
const [principal] = stage.querySelectorAll('paper-swatch-picker');
await until(() => zona.style.getPropertyValue('--primary-color') === '#00796b', 'el de entrada');
principal.color = '#6a1b9a';
await until(() => zona.style.getPropertyValue('--paper-indigo-500') === '#6a1b9a', 'los dos a la vez');
principal.color = '#00796b';
```

## Solo en una parte

Las variables se heredan: puestas en un elemento valen para todo lo que tenga dentro.

```html demo
<div class="archivo">
  <paper-checkbox checked>Archivado</paper-checkbox>
</div>
<paper-checkbox checked>En curso</paper-checkbox>

<style>
  .archivo { --primary-color: #616161; }
</style>
```

```js check
const [uno, otro] = stage.querySelectorAll('paper-checkbox');
const color = (one) => getComputedStyle(one).getPropertyValue('--primary-color').trim();
equal(color(uno), '#616161', 'dentro');
equal(color(otro) === '#616161', false, 'fuera no');
```

Un diálogo o un menú toman las del sitio donde están escritos, aunque se vean por encima de todo.

## Solo un componente

Cada componente tiene además sus propias variables, que mandan sobre las del tema. Están en su página, en «Variables CSS»:

```html demo
<paper-button class="borrar" raised>Borrar</paper-button>

<style>
  .borrar {
    --paper-button-ink-color: #fff;
    background: #b71c1c;
    color: #fff;
  }
</style>
```

```js check
const boton = stage.querySelector('paper-button');
equal(getComputedStyle(boton).backgroundColor, 'rgb(183, 28, 28)', 'el fondo');
```

Hasta dónde se puede llegar con el CSS de la página lo explica [Estilos](../guides/styling.md).

## Que se lea

Al elegir los colores, compruebe el contraste con su fondo: 4,5 para el texto corriente y 3 para los iconos, los bordes y el texto grande. [Colores](../foundations/colors.md) dice cuánto tienen los de serie.

Un color principal muy claro da problemas donde lleva texto blanco encima, como una barra o un día elegido del calendario.

## El tema oscuro

Todavía no lo hay. Cambiar solo el fondo y el texto no basta: varios componentes tienen grises propios, pensados para un fondo claro.

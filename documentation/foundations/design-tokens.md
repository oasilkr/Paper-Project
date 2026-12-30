# Las variables del tema

Las variables de CSS que comparten los componentes. Ninguna está puesta: cada componente lleva un valor de reserva, y si la página pone la variable, manda la página.

## Cómo se ponen

```css
html {
  --primary-color: #00796b;
  --paper-indigo-500: #00796b;
}
```

Si quiere leer una en su CSS, dé usted también la reserva, porque puede no estar:

```css
.enlace {
  color: var(--primary-color, light-dark(#3f51b5, #9fa8da));
}
```

Un componente mira primero su propia variable, luego la del tema y, si no hay ninguna, usa la reserva. Por ejemplo, `paper-badge` lee `--paper-badge-background`, después `--accent-color` y al final el rosa de serie.

```html demo
<div class="tema">
  <paper-chip id="tareas">Tareas</paper-chip>
  <paper-badge for="tareas" label="3"></paper-badge>
  <paper-chip id="avisos-nuevos">Avisos</paper-chip>
  <paper-badge class="propia" for="avisos-nuevos" label="5"></paper-badge>
</div>

<style>
  .tema { position: relative; --accent-color: #00796b; }
  .propia { --paper-badge-background: #b71c1c; }
</style>
```

```js check
const fondo = (one) => getComputedStyle(one.shadowRoot.querySelector('.badge, #badge')).backgroundColor;
const [una, otra] = stage.querySelectorAll('paper-badge');
await until(() => una.shadowRoot && otra.shadowRoot, 'definidas');
equal(fondo(una), 'rgb(0, 121, 107)', 'la del tema');
equal(fondo(otra), 'rgb(183, 28, 28)', 'la suya manda');
```

Donde hay dos valores, el segundo es el del [tema oscuro](../getting-started/theming.md#el-tema-oscuro).

## Colores principales

<!-- tema Colores principales -->

## Texto y fondos

<!-- tema Texto y fondos -->

## Sombras

<!-- tema Sombras -->

## Paletas de Polymer

Estos nombres son los de `paper-styles` de Polymer. Los leen unos pocos componentes para sus partes secundarias.

<!-- tema Paletas de Polymer -->

`--paper-indigo-500` es la única que hay que tener en cuenta casi siempre: póngala con el mismo color que `--primary-color`.

## Lo que no es una variable

La letra, los tamaños, las distancias y las esquinas no se cambian con el tema. Las de cada componente que sí se pueden cambiar están en su página, y las que comparten todos, en la [guía visual](visual-guide.md).

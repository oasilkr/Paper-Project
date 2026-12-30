# Elevación

La sombra dice qué está por encima de qué. Hay cinco alturas, y cuanto más arriba, más interrumpe.

## Las cinco

```html demo
<div class="alturas">
  <paper-card elevation="1"><div class="card-content">1</div></paper-card>
  <paper-card elevation="2"><div class="card-content">2</div></paper-card>
  <paper-card elevation="3"><div class="card-content">3</div></paper-card>
  <paper-card elevation="4"><div class="card-content">4</div></paper-card>
  <paper-card elevation="5"><div class="card-content">5</div></paper-card>
</div>

<style>
  .alturas { display: flex; flex-wrap: wrap; gap: 24px; padding: 8px; }
</style>
```

```js check
const sombras = new Set([...stage.querySelectorAll('paper-card')].map((one) => getComputedStyle(one).boxShadow));
equal(sombras.size, 5, 'cinco distintas');
```

| Altura | Para qué | De serie en |
| --- | --- | --- |
| Sin sombra | Lo que es parte de la página | `paper-button` plano, `paper-listbox` |
| 1 | Una hoja sobre la página | `paper-card`, `paper-button` con `raised` |
| 2 | Lo que se abre un momento | Las listas de `paper-autocomplete` y `paper-timepicker` |
| 3 y 4 | Lo que responde a la persona | `paper-button` con `raised`: 3 con el foco del teclado, 4 al pulsarlo |
| 5 | Lo que pide atención | `paper-dialog` |

## Ponerla

`elevation` está en `paper-card`, `paper-item` y `paper-expansion-panel`. En un componente propio la da `paperMaterialElevation`, de `paper-styles`.

Las filas de una lista van unidas. Con `elevation`, una se separa sola de las demás:

```html demo
<paper-listbox aria-label="Pedidos">
  <paper-item>Pedido 1042</paper-item>
  <paper-item elevation="2">Pedido 1043, urgente</paper-item>
  <paper-item>Pedido 1044</paper-item>
</paper-listbox>
```

```js check
const filas = [...stage.querySelectorAll('paper-item')];
await settle(filas[1]);
equal(getComputedStyle(filas[1]).marginTop, '8px', 'separada');
equal(getComputedStyle(filas[0]).boxShadow, 'none', 'las otras, planas');
```

## Cambiar las sombras

Cada altura lee una variable, y vale para todos los componentes a la vez:

```html demo
<div class="suave">
  <paper-card>
    <div class="card-content">Una sombra más ancha y más clara.</div>
  </paper-card>
</div>

<style>
  .suave { --shadow-elevation-2dp: 0 2px 16px rgba(0, 0, 0, 0.12); }
</style>
```

```js check
equal(getComputedStyle(stage.querySelector('paper-card')).boxShadow, 'rgba(0, 0, 0, 0.12) 0px 2px 16px 0px', 'la nueva');
```

Los nombres llevan el número de Material, no el de `elevation`: `2dp`, `4dp`, `6dp`, `8dp` y `16dp`, de la 1 a la 5.

## Consejos

- Una sola cosa por encima de todo a la vez. Si hay un diálogo, que nada compita con él.
- No haga con sombra lo que hace una línea. Para separar dos partes de una hoja está `paper-divider`.
- Con alto contraste no hay sombras: los componentes ponen un borde en su lugar.

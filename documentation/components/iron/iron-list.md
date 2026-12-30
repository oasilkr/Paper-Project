Una lista de miles de cosas que solo pone en la página las que se ven. Al desplazarse, aprovecha las mismas filas para lo siguiente.

## Demostración

```html playground selection-enabled multi-selection grid --paper-item-min-height
<iron-list id="mil" aria-label="Pedidos" style="height: 240px">
  <template><paper-item>Pedido [[item]]</paper-item></template>
</iron-list>

<script type="module">
  const mil = document.getElementById('mil');
  mil.items = Array.from({ length: 1000 }, (_, i) => i + 1);
</script>
```

Hay 1000 filas, pero en la página nunca pasan de unas veinte.

## Cuándo usarlo

| Si son | Es mejor |
| --- | --- |
| Hasta unos cientos de filas | `paper-listbox` o una lista corriente: más sencillo, y el navegador encuentra el texto |
| Datos en columnas | `paper-table` |
| Miles de filas o fichas con forma propia | `iron-list` |
| Datos que llegan a trozos | `iron-list` con `iron-scroll-threshold` |

## Uso básico

Un `<template>` con un solo elemento dice cómo es cada fila. `[[item]]` es el dato y `[[index]]`, su puesto. La lista necesita un alto.

```html demo
<iron-list id="clientes" aria-label="Clientes" style="height: 160px">
  <template>
    <paper-item>
      <paper-item-body two-line>
        <div>[[item.nombre]]</div>
        <div secondary>[[item.ciudad]]</div>
      </paper-item-body>
    </paper-item>
  </template>
</iron-list>

<script type="module">
  import '@peipers/iron-list';
  import '@peipers/paper-item';
  import '@peipers/paper-item/paper-item-body.js';

  const ciudades = ['Lima', 'Quito', 'Bogotá'];
  document.getElementById('clientes').items = Array.from(
    { length: 5000 },
    (_, i) => ({ nombre: `Cliente ${i + 1}`, ciudad: ciudades[i % 3] }),
  );
</script>
```

```js check
const lista = stage.querySelector('iron-list');
await until(() => lista.querySelector('paper-item'), 'hay filas');
const filas = lista.querySelectorAll('paper-item');
equal(filas.length < 20, true, 'solo las que se ven');
equal(filas[0].textContent.includes('Cliente 1'), true, 'con su dato');
equal(filas[0].getAttribute('aria-setsize'), '5000', 'y el total');
```

En la plantilla, `[[item.nombre]]` escribe un texto; `title$="[[item.nombre]]"`, un atributo; `checked="[[item.listo]]"`, una propiedad; y `[[!item.listo]]`, lo contrario.

## Ejemplos

### Elegir

Con `selection-enabled`, pulsar una fila la elige. Lo que esté en `slot="item-action"` sigue siendo suyo. Con `multi-selection` se eligen varias.

```html demo
<iron-list id="fotos" aria-label="Fotos" selection-enabled multi-selection
  style="height: 144px">
  <template><paper-item>Foto [[item]]</paper-item></template>
</iron-list>
<paper-chip id="cuantas">Ninguna</paper-chip>

<script type="module">
  import '@peipers/paper-chip';

  const fotos = document.getElementById('fotos');
  fotos.items = Array.from({ length: 800 }, (_, i) => i + 1);
  fotos.addEventListener('selected-items-changed', (event) => {
    const dice = event.detail.value.join(', ') || 'Ninguna';
    document.getElementById('cuantas').textContent = dice;
  });
</script>

<style>
  #fotos > .iron-selected { background: rgba(0, 0, 0, 0.12); }
</style>
```

```js check
const fotos = stage.querySelector('iron-list');
const dice = () => stage.querySelector('paper-chip').textContent;
await until(() => fotos.querySelector('paper-item'), 'hay filas');
const [una, , otra] = fotos.querySelectorAll('paper-item');
una.click();
otra.click();
await until(() => dice() === '1, 3', 'dos');
una.click();
await until(() => dice() === '3', 'y se quita');
```

### En rejilla

Con `grid` caben varias por línea. Cada ficha necesita un ancho y un alto fijos.

```html demo
<iron-list id="colores" aria-label="Colores" grid style="height: 176px">
  <template>
    <div class="ficha" style$="background: [[item]]">[[index]]</div>
  </template>
</iron-list>

<style>
  .ficha { width: 88px; height: 88px; padding: 8px; color: #212121; }
</style>

<script type="module">
  document.getElementById('colores').items = Array.from(
    { length: 600 },
    (_, i) => `hsl(${(i * 37) % 360} 60% 80%)`,
  );
</script>
```

```js check
const colores = stage.querySelector('iron-list');
await until(() => colores.querySelectorAll('.ficha').length > 2, 'hay fichas');
const [una, otra] = colores.querySelectorAll('.ficha');
const arriba = (ficha) => ficha.getBoundingClientRect().top;
equal(arriba(una), arriba(otra), 'dos en la misma línea');
```

### Que sigan llegando

`iron-scroll-threshold` avisa al acercarse al final, y usted añade más.

```html demo
<iron-list id="avisos" aria-label="Avisos" style="height: 144px">
  <template><paper-item>Aviso [[item]]</paper-item></template>
</iron-list>
<iron-scroll-threshold id="fin" scroll-target="avisos"></iron-scroll-threshold>

<script type="module">
  import '@peipers/iron-scroll-threshold';

  const avisos = document.getElementById('avisos');
  const fin = document.getElementById('fin');
  const sigue = (n) => Array.from({ length: 20 }, (_, i) => n + i + 1);
  avisos.items = sigue(0);
  await avisos.updateComplete;
  fin.clearTriggers();
  fin.addEventListener('lower-threshold', async () => {
    avisos.items = [...avisos.items, ...sigue(avisos.items.length)];
    await avisos.updateComplete;
    fin.clearTriggers();
  });
</script>
```

```js check
const avisos = stage.querySelector('iron-list');
await until(() => avisos.items?.length === 20, 'los primeros');
await until(() => avisos.scrollHeight > 500, 'con su alto');
await wait(250);
avisos.scrollTop = avisos.scrollHeight;
await until(() => avisos.items.length === 40, 'y los siguientes');
```

### Ir a una

`scrollToIndex()` la pone arriba; `focusItem()`, además, le da el foco.

```html demo
<iron-list id="dias" aria-label="Días" style="height: 144px">
  <template><paper-item>Día [[item]]</paper-item></template>
</iron-list>
<paper-button id="doscientos" raised>Ir al 200</paper-button>

<script type="module">
  import '@peipers/paper-button';

  const dias = document.getElementById('dias');
  dias.items = Array.from({ length: 365 }, (_, i) => i + 1);
  document.getElementById('doscientos').addEventListener('click', () => {
    dias.scrollToIndex(199);
  });
</script>
```

```js check
const dias = stage.querySelector('iron-list');
await until(() => dias.querySelector('paper-item'), 'hay filas');
stage.querySelector('paper-button').click();
await until(() => dias.firstVisibleIndex === 199, 'el 200, arriba');
```

## Anatomía

```html anatomy
<iron-list id="partes" aria-label="Partes" style="width: 200px; height: 132px">
  <template><paper-item>Fila [[item]]</paper-item></template>
</iron-list>
```

```js anatomy
const lista = document.querySelector('iron-list');
lista.items = Array.from({ length: 100 }, (_, i) => i + 1);
```

1. **Lista** (`:host`, izquierda): lo que se desplaza, con el alto que le dé usted.
2. **Fila** (`paper-item`, derecha): una de las pocas que hay, puesta en su sitio.
3. **Caja** (`#items`, arriba): mide lo que medirían todas juntas.

## Estructura interna

```html structure
<div id="items" part="items">
  <slot></slot>
</div>
```

## Estilos internos

Cuando nadie le dice otra cosa, se desplaza ella:

<!-- css :host([data-scroller]) -->

Las filas van sueltas, cada una movida hasta su sitio:

<!-- css #items > ::slotted(*) -->

## Personalización

El aspecto es el de las filas, que son suyas: use las variables de lo que ponga en la plantilla. La elegida lleva la clase `iron-selected`.

`::part(items)` es la caja que contiene todas. No le cambie el alto: lo calcula la lista.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Vacía | No hay `items` | Nada: no dibuja filas | — | Una lista vacía |
| Con filas | `items` | Las que se ven | `firstVisibleIndex` y `lastVisibleIndex` | «Lista», y cada fila con su puesto y el total |
| Fila con foco | El tabulador y las flechas | Lo que diga la fila | — | Lo que lleva la fila |
| Fila elegida | Pulsarla, Intro o `selectItem()` | La clase `iron-selected` | `selectedItem` y `selected-item-changed`, o `selected-items-changed` | «Seleccionada» |

## Accesibilidad

- **Papel.** Es una lista y, si se puede elegir, un `listbox`. Cada fila dice su puesto y el total, aunque no estén todas en la página. Un enlace o un botón siguen siendo lo que son.
- **Nombre.** Póngale `aria-label`.
- **Teclado.** El tabulador entra en una fila; las flechas pasan de una a otra, y en rejilla también a los lados. Intro elige.
- **Buscar en la página.** El navegador solo encuentra lo que está dibujado. Con muchas filas, ofrezca `paper-search`.

## Encaja con

- `paper-item`: es una opción si se puede elegir y, si no, un elemento de la lista. <!-- prueba: un paper-item es una opción si se puede elegir y, si no, un elemento de la lista -->
- `iron-group`: sus grupos llegan a la lista como datos. <!-- prueba: iron-group dentro de una lista no es una fila; sus grupos llegan a iron-list -->
- Los controles de una fila: usarlos no la elige. <!-- prueba: selección: clic en la fila sí, en un control de dentro no; una o varias -->

## Dependencias

- `iron-behaviors`: la plantilla y las acciones de una fila.
- `iron-resizable-behavior`: volver a medir cuando cambia lo que la contiene.
- `iron-scroll-target-behavior`: qué es lo que se desplaza.

## Diferencias con Polymer

Hace lo de `@polymer/iron-list` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| La plantilla admitía dos llaves, `{{…}}`, funciones y `on-tap` | Solo `[[…]]`. Los eventos se escuchan en la lista, con `modelForElement()` |
| Una fila que cambiaba de alto pedía `notifyResize()` | Se recoloca sola |
| No decía cuántas filas hay ni cuál es cada una | Lo dice |
| Lo elegido se marcaba solo en el modelo | También con la clase `iron-selected` y `aria-selected` |

## Limitaciones

- Necesita un alto, o un `scroll-target` que lo tenga.
- Las filas se reutilizan: lo que cambie dentro de una guárdelo en su dato, o aparecerá en otra.
- Al cambiar lo de dentro de `items`, asigne la lista otra vez o llame a `requestUpdate('items')`.
- En rejilla, todas las fichas miden lo que la primera.

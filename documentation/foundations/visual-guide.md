# Guía visual

Las medidas que comparten las piezas de Paper. Sígalas en lo que haga usted, y no se notará dónde acaba la biblioteca y dónde empieza su aplicación.

## Las tres reglas

- **Esquinas de 2 px** en tarjetas y en las listas que se abren.
- **La fila marcada, en gris**: `rgba(0, 0, 0, 0.12)`. Es la que señala el teclado, y la que ya está puesta en un campo con lista. En una lista suelta, la elegida va en negrita.
- **8 px por encima y por debajo** de una lista.

```html demo
<paper-listbox aria-label="Bandejas" selected="1">
  <paper-item>Recibidos</paper-item>
  <paper-item>Enviados</paper-item>
  <paper-item>Borradores</paper-item>
</paper-listbox>
```

```js check
const lista = stage.querySelector('paper-listbox');
const filas = stage.querySelectorAll('paper-item');
await settle(lista);
equal(getComputedStyle(lista).paddingTop, '8px', 'encima');
equal(getComputedStyle(lista).paddingBottom, '8px', 'debajo');
equal(Math.round(filas[0].getBoundingClientRect().height), 48, 'una fila');
```

## Todo en múltiplos de 8

Las distancias son 8, 16 o 24 px; dentro de una pieza pequeña, también 4.

| Medida | Dónde |
| --- | --- |
| 8 px | Entre dos cosas que van juntas; encima y debajo de una lista |
| 16 px | El margen de una tarjeta, de una fila, de una barra |
| 24 px | El margen de un diálogo; entre dos tarjetas |

## Los altos

```html demo
<div class="altos">
  <paper-icon-button icon="search" aria-label="Buscar"></paper-icon-button>
  <paper-fab icon="add" aria-label="Añadir"></paper-fab>
  <paper-fab mini icon="add" aria-label="Añadir, pequeño"></paper-fab>
  <paper-chip>Factura</paper-chip>
</div>

<style>
  .altos { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
</style>
```

```js check
const altos = [...stage.querySelector('.altos').children].map((one) => Math.round(one.getBoundingClientRect().height)).join();
equal(altos, '40,56,40,32', 'los de la tabla');
```

| Pieza | Alto |
| --- | --- |
| Una barra: `app-toolbar`, `paper-toolbar` | 64 px; `paper-toolbar`, 56 en el teléfono |
| Un campo con su etiqueta | 62 px |
| `paper-fab` | 56 px; 40 con `mini` |
| Una fila, unas pestañas | 48 px |
| `paper-icon-button` | 40 px |
| `paper-chip` | 32 px |
| Un icono | 24 px |

## Las esquinas que no son de 2 px

Hay unas pocas, y son a propósito:

| Pieza | Esquinas |
| --- | --- |
| Lo que es redondo: `paper-fab`, `paper-icon-button`, `paper-avatar` | Un círculo |
| `paper-chip` | Media altura |
| `paper-button` | 3 px |
| `paper-dialog`, `paper-listbox` | Ninguna: son rectas |
| `paper-carousel` | 12 px: `--paper-carousel-item-radius` |
| `paper-segmented-button` | 6 px |
| `paper-snackbar`, `paper-menu`, `paper-bottom-sheet`, las filas de `paper-tree` y los campos con `outlined` | 4 px |

## Las palabras

- Los botones dicen lo que pasa al pulsarlos: «Guardar», no «Aceptar».
- Las etiquetas de un campo son cortas y no llevan dos puntos.
- Un mensaje de error dice qué falta: «Escriba un correo», no «Valor no válido».
- Mayúscula solo la primera. `paper-button` pone las suyas él mismo.

## Antes de darlo por bueno

1. Póngalo al lado de una pieza de Paper parecida. Si algo salta a la vista, no está bien todavía.
2. Mírelo en un teléfono: a 390 px nada se sale por los lados.
3. Recórralo con el tabulador: se ve siempre dónde está el foco.

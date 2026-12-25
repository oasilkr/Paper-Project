Una línea de un píxel que separa contenido, horizontal o vertical. Entre las filas de una lista no cuenta como una fila.

## Demostración

```html playground inset --paper-divider-color --paper-divider-width --paper-divider-inset
<paper-divider></paper-divider>
```

## Cuándo usarlo

Para separar grupos: las filas de una lista, el contenido y las acciones de una tarjeta, los botones de una barra. Si basta con dejar espacio, no hace falta una línea.

## Uso básico

```html demo
<p>Lo de arriba</p>
<paper-divider></paper-divider>
<p>Lo de abajo</p>

<script type="module">
  import '@peipers/paper-divider';
</script>
```

```js check
const linea = stage.querySelector('paper-divider');
equal(linea.offsetHeight, 1, 'un píxel');
equal(linea.getAttribute('role'), 'separator', 'es un separador');
```

## Ejemplos

### Entre las filas de una lista

No se elige ni recibe el foco: las flechas pasan de largo.

```html demo
<paper-listbox aria-label="Carpetas" selected="0" style="width: 240px">
  <paper-item>Recibidos</paper-item>
  <paper-item>Enviados</paper-item>
  <paper-divider></paper-divider>
  <paper-item>Papelera</paper-item>
</paper-listbox>
```

```js check
const lista = stage.querySelector('paper-listbox');
equal(lista.items.length, 3, 'la línea no es una fila');
```

### Alineada con el texto

Con `inset` empieza donde el texto de un `paper-icon-item`.

```html demo
<paper-listbox aria-label="Carpetas" style="width: 280px">
  <paper-icon-item>
    <iron-icon icon="inbox" slot="item-icon"></iron-icon>
    Recibidos
  </paper-icon-item>
  <paper-divider inset></paper-divider>
  <paper-icon-item>
    <iron-icon icon="send" slot="item-icon"></iron-icon>
    Enviados
  </paper-icon-item>
</paper-listbox>
```

```js check
const lista = stage.querySelector('paper-listbox').getBoundingClientRect();
const linea = stage.querySelector('paper-divider').getBoundingClientRect();
equal(Math.round(linea.left - lista.left), 72, 'deja 72 px');
```

### Vertical, entre botones

```html demo
<div style="display: flex; align-items: center">
  <paper-button>Copiar</paper-button>
  <paper-button>Pegar</paper-button>
  <paper-divider vertical></paper-divider>
  <paper-button>Deshacer</paper-button>
</div>
```

```js check
const linea = stage.querySelector('paper-divider');
equal(linea.offsetWidth, 1, 'un píxel de ancho');
equal(linea.offsetHeight, linea.parentElement.offsetHeight, 'del alto de la fila');
```

### En una tarjeta

```html demo
<paper-card heading="Reunión" style="width: 300px">
  <div class="card-content">El jueves a las diez, en la sala grande.</div>
  <paper-divider></paper-divider>
  <div class="card-actions"><paper-button>Aceptar</paper-button></div>
</paper-card>
```

```js check
equal(stage.querySelector('paper-divider').offsetWidth, stage.querySelector('paper-card').offsetWidth, 'de lado a lado');
```

## Anatomía

```html anatomy x3
<paper-divider></paper-divider>
```

1. **Línea** (`:host`, abajo): el borde de arriba del propio elemento; en vertical, el de la izquierda. Con `inset` empieza a 72 px.

## Estructura interna

```html structure
```

Está vacío: la línea es el borde del propio elemento, y no admite contenido.

## Estilos internos

La línea es un borde, y no un fondo: así se sigue viendo con los colores forzados del sistema.

<!-- css :host { display, flex, border-top } -->

En vertical se estira en una fila flexible, y en una línea de texto tiene un alto propio:

<!-- css :host([vertical]) -->

<!-- css :host([inset]:not([vertical])) -->

## Personalización

```html demo
<style>
  .gruesa {
    --paper-divider-color: #3f51b5;
    --paper-divider-width: 3px;
    margin: 16px 0;
  }
</style>

<paper-divider class="gruesa"></paper-divider>
```

```js check
const estilo = getComputedStyle(stage.querySelector('paper-divider'));
equal(`${estilo.borderTopWidth} ${estilo.borderTopColor}`, '3px rgb(63, 81, 181)', 'grosor y color');
```

Sin color propio toma el de `--divider-color`, que comparten todas las líneas de Paper.

## Estados

No tiene. Es una línea fija: no se pulsa, no recibe el foco y no emite eventos.

## Accesibilidad

- **Papel.** `role="separator"`, con `aria-orientation`. Si la página pone otro `role`, se respeta.
- **En una lista de opciones.** Ahí ARIA solo admite opciones, así que es un adorno: `role="presentation"`. En un `paper-menu` sigue siendo un separador.
- **Teclado.** No recibe el foco, y las flechas de una lista pasan de largo.

## Encaja con

- `paper-listbox`: ni se elige ni recibe el foco. <!-- prueba: en paper-listbox no es una fila: ni se elige ni recibe el foco -->
- `paper-icon-item`: con `inset`, empieza donde su texto. <!-- prueba: inset: empieza donde el texto de un paper-icon-item -->
- `paper-dropdown-menu`: entre sus opciones no es una opción. <!-- prueba: paper-divider: entre las opciones de un menú no es una opción; en una tarjeta ocupa el ancho -->
- `paper-card`: separa contenido y acciones de lado a lado. <!-- prueba: en paper-card separa contenido y acciones a todo el ancho -->

## Limitaciones

- No lleva texto en medio.
- Se decide si es un separador o un adorno al ponerlo en la página: si después se cambia el `role` de la lista, hay que quitarlo y volverlo a poner.

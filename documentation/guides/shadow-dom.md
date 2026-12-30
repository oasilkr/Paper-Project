# Shadow DOM

Cada componente guarda lo que tiene dentro en un shadow root: un trozo de documento aparte, con sus estilos y sus `id`. Esta página dice qué pasa esa frontera y qué no.

## Qué la pasa

| Qué | ¿Pasa? | Entonces |
| --- | --- | --- |
| Los selectores de su CSS | No | Use las variables y las partes del componente |
| Las variables de CSS | Sí | Por eso se cambian los colores desde fuera |
| Lo que se hereda: la letra, el color del texto | Sí | Salvo que el componente ponga el suyo |
| `querySelector` | No | Use sus propiedades y sus métodos |
| Los `id` | No | `for` y `from` buscan en su misma raíz |
| Los eventos | Depende de cada uno | Está en la tabla de cada componente |
| Lo que usted escribe dentro de la etiqueta | Es de su página | Su CSS y sus selectores lo alcanzan |

## Lo suyo sigue siendo suyo

Lo que se pone entre las etiquetas de un componente no entra en su shadow root: se ve en un hueco, pero sigue en la página.

```html demo
<paper-card class="aviso" heading="Aviso">
  <div class="card-content"><em>Mañana</em> no hay reparto.</div>
</paper-card>

<style>
  .aviso em { color: light-dark(#b71c1c, #ff8a65); }
</style>
```

```js check
const tarjeta = stage.querySelector('paper-card');
equal(getComputedStyle(stage.querySelector('.aviso em')).color, 'rgb(183, 28, 28)', 'su CSS llega');
equal(tarjeta.shadowRoot.querySelector('em'), null, 'y no está dentro');
```

## Los eventos

Un evento sale del shadow root si es `composed`. Fuera, su `target` es el componente y no la pieza de dentro que lo lanzó. El camino completo está en `event.composedPath()`.

Los de Paper que hacen falta fuera salen, o se lanzan ya desde el propio componente. Si uno no burbujea, como casi todos los `…-changed`, hay que escucharlo en el elemento y no en la página.

## En un componente propio

Dentro de su shadow root, las piezas de Paper se usan igual. Lo que se une por `id` tiene que estar en la misma raíz, y ahí lo está:

```html demo
<mis-contactos></mis-contactos>

<script type="module">
  import { LitElement, html } from 'lit';
  import '@peipers/paper-input';
  import '@peipers/iron-filter';
  import '@peipers/paper-listbox';
  import '@peipers/paper-item';

  class MisContactos extends LitElement {
    render() {
      return html`
        <paper-input id="buscar" label="Buscar"></paper-input>
        <iron-filter for="lista" query-from="buscar"></iron-filter>
        <paper-listbox id="lista" aria-label="Contactos">
          <paper-item>Ana Mora</paper-item>
          <paper-item>Bruno Rojas</paper-item>
        </paper-listbox>
      `;
    }
  }
  customElements.define('mis-contactos', MisContactos);
</script>
```

```js check
const mio = stage.querySelector('mis-contactos');
await until(() => mio.shadowRoot?.querySelector('paper-input'), 'definido');
const campo = mio.shadowRoot.querySelector('paper-input');
const filas = [...mio.shadowRoot.querySelectorAll('paper-item')];
campo.value = 'ana';
await until(() => !filas[0].hidden && filas[1].hidden, 'filtra dentro de su raíz');
campo.value = '';
```

El CSS de su página no llega ahí dentro, tampoco a las clases de `iron-flex-layout`: en un componente propio van en su `styles`.

## Lo que une la página

`<label for>` funciona con los campos de Paper si los dos están en la misma raíz. `aria-labelledby` y `aria-describedby`, también: los `id` que nombran no pasan la frontera.

Desde fuera, `document.activeElement` es el componente entero. Qué tiene el foco por dentro lo dice su `shadowRoot.activeElement`.

## Mirar dentro

El shadow root es abierto y se ve en las herramientas del navegador. Puede mirarlo, pero no se apoye en lo que encuentre: los nombres de dentro cambian sin avisar. Lo que se mantiene son los atributos, las propiedades, los eventos, los huecos, las partes y las variables.

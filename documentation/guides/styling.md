# Estilos

Cuatro maneras de cambiar el aspecto de un componente, de la que menos se mete a la que más. Empiece por la primera que le sirva.

## Las cuatro

| Con | Se cambia | Dónde se busca |
| --- | --- | --- |
| Una variable del tema | Un color en todos a la vez | [Las variables del tema](../foundations/design-tokens.md) |
| Una variable suya | Algo de ese componente | Su página, en «Variables CSS» |
| CSS en la etiqueta | Dónde va, cuánto mide, su fondo | — |
| Una parte, con `::part` | Una pieza de dentro | Su página, en «Partes» |

```html demo
<div class="fichas">
  <paper-card class="ficha" heading="Ana Mora">
    <div class="card-content">Contabilidad</div>
  </paper-card>
</div>

<style>
  .fichas { --shadow-elevation-2dp: 0 1px 8px rgba(0, 0, 0, 0.2); }
  .ficha {
    max-width: 240px;
    color-scheme: light;
    background: #f5f5f5;
    color: #212121;
  }
  .ficha::part(title) { font-size: 20px; }
</style>
```

```js check
const ficha = stage.querySelector('paper-card');
await settle(ficha);
const titulo = ficha.shadowRoot.querySelector('[part~="title"]');
equal(getComputedStyle(titulo).fontSize, '20px', 'la parte');
equal(getComputedStyle(ficha).boxShadow, 'rgba(0, 0, 0, 0.2) 0px 1px 8px 0px', 'el tema');
equal(getComputedStyle(ficha).backgroundColor, 'rgb(245, 245, 245)', 'la etiqueta');
```

## Quién manda

- Lo que pone la página en la etiqueta gana a lo que trae el componente. Sin `!important`.
- Gana también en los estados. Si le pone un fondo a un `paper-button`, lo conserva deshabilitado: ponga el de ese estado aparte.
- En una parte pasa lo mismo: `::part` gana.
- Una variable suya gana a la del tema.

```css
paper-button {
  background: #00796b;
  color: #fff;
}

paper-button[disabled] {
  background: #eaeaea;
  color: #6b6b6b;
}
```

## Según el estado

Los estados que se notan se reflejan en un atributo, así que valen como selector: `[checked]`, `[disabled]`, `[invalid]`, `[opened]`. En la tabla de cada componente dicen «se refleja».

```html demo
<paper-checkbox class="hecha" checked>Llamar a Ana</paper-checkbox>
<paper-checkbox class="hecha">Pedir las cajas</paper-checkbox>

<style>
  .hecha[checked] { text-decoration: line-through; }
</style>
```

```js check
const [una, otra] = stage.querySelectorAll('paper-checkbox');
const raya = (one) => getComputedStyle(one).textDecorationLine;
equal([raya(una), raya(otra)].join(), 'line-through,none', 'solo la marcada');
```

La fila elegida de una lista lleva la clase `iron-selected`.

## Colocarlos

Cada componente ocupa lo suyo: los campos y las tarjetas, el ancho que haya; los botones y las casillas, solo lo que necesitan. Póngalos con `flex` o `grid`, como cualquier elemento:

```html demo
<form class="direccion">
  <paper-input label="Calle"></paper-input>
  <paper-input label="Número"></paper-input>
</form>

<style>
  .direccion {
    display: grid;
    grid-template-columns: 3fr 1fr;
    gap: 16px;
  }
</style>
```

```js check
const [calle, numero] = [...stage.querySelectorAll('paper-input')].map((one) => one.getBoundingClientRect());
equal(Math.round(calle.top), Math.round(numero.top), 'en la misma línea');
equal(calle.width > numero.width * 2, true, 'la calle, más ancha');
```

## Lo que no se puede

- **Los selectores de la página no entran.** `paper-card .title` no encuentra nada: el título está en el shadow root. Use la parte.
- **Una parte no lleva a otra.** Detrás de `::part(title)` no cabe un selector de hijos.
- **`@apply` ya no existe.** En Polymer se cambiaban muchas cosas con mixins: ningún navegador los entiende. La página de cada componente dice con qué se hace ahora.
- **Si no hay ni variable ni parte,** ese detalle no se cambia desde fuera. Puede [heredar del componente](architecture.md#partir-de-uno-que-ya-existe).

Coloca un elemento respecto de otro, o en el centro de la ventana, y no deja que se salga. Lo usan los menús, los diálogos y las listas desplegables.

## Cuándo usarlo

Para hacer un componente que aparece al lado de algo.

| Si hace falta | Es mejor |
| --- | --- |
| Un menú o una lista desplegable | `paper-menu` o `iron-dropdown` |
| Que además se abra, se cierre y tenga foco | `iron-overlay-behavior`, que ya lo lleva |
| Un rótulo | `paper-tooltip` |
| Algo que no se mueve del sitio | CSS |

## Uso básico

La clase extiende `IronFitBehavior` y llama a `fit()` cuando ya se ve.

```html demo
<paper-button id="abre-nota" raised>Ver la nota</paper-button>
<mi-nota id="nota" horizontal-align="left" vertical-align="top" no-overlap hidden>
  Se entrega por la puerta de atrás.
</mi-nota>

<script type="module">
  import { css, html } from 'lit';
  import { IronFitBehavior } from '@peipers/iron-fit-behavior';
  import '@peipers/paper-button';

  class MiNota extends IronFitBehavior {
    static styles = css`
      :host { padding: 16px; background: #fff; box-shadow: 0 2px 4px #0006; z-index: 1; }
      :host([hidden]) { display: none; }
    `;
    render() { return html`<slot></slot>`; }
  }
  customElements.define('mi-nota', MiNota);

  const boton = document.getElementById('abre-nota');
  const nota = document.getElementById('nota');
  boton.addEventListener('click', () => {
    nota.hidden = !nota.hidden;
    nota.positionTarget = boton;
    if (nota.hidden) nota.resetFit();
    else nota.refit();
  });
</script>
```

```js check
const boton = stage.querySelector('paper-button');
const nota = stage.querySelector('mi-nota');
boton.scrollIntoView({ block: 'center' });
boton.click();
const [a, b] = [boton, nota].map((one) => one.getBoundingClientRect());
equal(Math.abs(b.top - a.bottom) < 2, true, 'justo debajo');
equal(Math.abs(b.left - a.left) < 2, true, 'y alineada');
boton.click();
equal(nota.offsetHeight, 0, 'se quita');
```

## Configuración

| Para | Atributos |
| --- | --- |
| Con qué lado se alinea | `horizontal-align`: `left`, `center`, `right` o `auto`; `vertical-align`: `top`, `middle`, `bottom` o `auto` |
| Que no lo tape | `no-overlap` |
| Separarlo | `horizontal-offset`, `vertical-offset` |
| Que cambie de lado si no cabe | `dynamic-align` |

Desde JavaScript, `positionTarget` es con qué se alinea; `fitInto`, dentro de qué tiene que caber; `sizingTarget`, la parte que se encoge.

## Ejemplos

### En el centro

Sin alineación, sale en el centro de `fitInto`. Si no se dice, el de la ventana.

```html demo
<paper-button id="centra" raised>Centrar en el cuadro</paper-button>
<div id="cuadro" style="height: 120px; margin-top: 16px; background: #e8eaf6"></div>
<mi-aviso id="aviso-centro" hidden>Aquí</mi-aviso>

<script type="module">
  import { css, html } from 'lit';
  import { IronFitBehavior } from '@peipers/iron-fit-behavior';

  class MiAviso extends IronFitBehavior {
    static styles = css`
      :host { padding: 8px 16px; background: #fff; }
      :host([hidden]) { display: none; }
    `;
    render() { return html`<slot></slot>`; }
  }
  customElements.define('mi-aviso', MiAviso);

  const centrado = document.getElementById('aviso-centro');
  centrado.fitInto = document.getElementById('cuadro');
  document.getElementById('centra').addEventListener('click', () => {
    centrado.hidden = !centrado.hidden;
    if (!centrado.hidden) centrado.refit();
  });
</script>
```

```js check
const boton = stage.querySelector('paper-button');
const cuadro = stage.querySelector('#cuadro');
boton.scrollIntoView({ block: 'center' });
boton.click();
const middle = (one) => {
  const { left, right, top, bottom } = one.getBoundingClientRect();
  return [(left + right) / 2, (top + bottom) / 2];
};
const [a, b] = [middle(cuadro), middle(stage.querySelector('mi-aviso'))];
equal(Math.abs(a[0] - b[0]) < 2 && Math.abs(a[1] - b[1]) < 2, true, 'en medio');
boton.click();
```

## Casos límite

- **No cabe.** Con `dynamic-align` prueba el lado contrario. Si tampoco cabe, se corre lo justo.
- **Es más grande que la ventana.** Se encoge `sizingTarget`, con su barra de desplazamiento si tiene `overflow`.
- **El CSS ya fija un lado.** Lo respeta: con `top: 0` solo se coloca en horizontal.
- **Cambia de tamaño o se desplaza la página.** No se entera solo: llame a `refit()`.

## Accesibilidad

Solo coloca. El foco, el papel y cerrar con Escape son del componente, o de `iron-overlay-behavior`.

## Encaja con

- `iron-dropdown`: se abre alineado con lo que lo contiene. <!-- prueba: horizontal-align y vertical-align colocan respecto de positionTarget -->

## Diferencias con Polymer

Hace lo de `@polymer/iron-fit-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronFitBehavior` se añadía a una lista | Es una clase que se extiende |
| Con `dynamic-align`, si no cabía por ningún lado se quedaba cortado | Se corre lo justo para caber |

## Limitaciones

- Usa `position: fixed`. Dentro de algo con `transform` sale desplazado.
- Mide el elemento: tiene que verse cuando se llama a `fit()`.

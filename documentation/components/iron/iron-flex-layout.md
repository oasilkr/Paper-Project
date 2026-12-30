Clases y trozos de CSS para poner cosas en fila o en columna con flexbox, con los nombres de Polymer.

## Cuándo usarlo

Sobre todo para pasar a Paper una página que ya usaba estas clases.

| Si | Es mejor |
| --- | --- |
| Empieza de nuevo | Escribir `display: flex` en su CSS |
| Hace falta la estructura de una aplicación | `app-layout` |

## Uso básico

`useLayoutClasses()` las pone en la página. Se le dice cuáles; sin decirlo, todas.

```html demo
<div class="layout horizontal center">
  <paper-avatar name="Ana Ríos"></paper-avatar>
  <span class="flex" style="padding: 0 16px">Ana Ríos</span>
  <paper-button>Escribir</paper-button>
</div>

<script type="module">
  import { ironFlex, useLayoutClasses } from '@peipers/iron-flex-layout';
  import '@peipers/paper-avatar';
  import '@peipers/paper-button';

  useLayoutClasses(document, ironFlex);
</script>
```

```js check
const [foto, nombre, boton] = stage.querySelector('.layout').children;
equal(getComputedStyle(stage.querySelector('.layout')).display, 'flex', 'en fila');
equal(nombre.offsetWidth > boton.offsetWidth * 1.2, true, 'el nombre ocupa lo que sobra');
```

## Configuración

| Se importa | Clases |
| --- | --- |
| `ironFlex` | `layout` con `horizontal`, `vertical`, `inline`, `wrap`, `center` o `center-justified`; `flex`, `flex-auto`, `flex-none` |
| `ironFlexReverse` | `horizontal-reverse`, `vertical-reverse`, `wrap-reverse` |
| `ironFlexAlignment` | `start`, `end`, `baseline`, `end-justified`, `around-justified`, `justified`, `self-start`, `self-center`, `self-end`, `self-stretch` y otras |
| `ironFlexFactors` | `flex-1` a `flex-12` |
| `ironPositioning` | `block`, `invisible`, `relative`, `fit`, `scroll`, `fullbleed`, `fixed-top` y las de los otros lados |

`layout` lleva lo mismo como trozos de CSS, para escribirlos dentro de una regla.

## Ejemplos

### Dentro de un componente

Las clases se añaden a `styles`. Los trozos de `layout` van dentro de una regla.

```html demo
<mi-cabecera></mi-cabecera>

<script type="module">
  import { LitElement, css, html } from 'lit';
  import { ironFlex, layout } from '@peipers/iron-flex-layout';

  class MiCabecera extends LitElement {
    static styles = [ironFlex, css`
      :host {
        ${layout.horizontal} ${layout.center}
        padding: 16px;
        background: #e8eaf6;
        color: #212121;
      }
    `];
    render() {
      return html`<span class="flex">Pedidos</span><span>7 nuevos</span>`;
    }
  }
  customElements.define('mi-cabecera', MiCabecera);
</script>
```

```js check
const cabecera = stage.querySelector('mi-cabecera');
equal(getComputedStyle(cabecera).display, 'flex', 'en fila');
const [titulo, nuevos] = cabecera.shadowRoot.querySelectorAll('span');
equal(titulo.offsetWidth > nuevos.offsetWidth, true, 'el título ocupa lo que sobra');
```

### Partes desiguales

`flex-2` ocupa el doble que `flex-1`.

```html demo
<div class="layout horizontal" style="color: #212121">
  <div class="flex-1" style="padding: 16px 0; background: #c5cae9">Una</div>
  <div class="flex-2" style="padding: 16px 0; background: #e8eaf6">Dos</div>
</div>

<script type="module">
  import {
    ironFlex, ironFlexFactors, useLayoutClasses,
  } from '@peipers/iron-flex-layout';

  useLayoutClasses(document, ironFlex, ironFlexFactors);
</script>
```

```js check
const [una, dos] = stage.querySelector('.layout').children;
equal(Math.abs(dos.offsetWidth - una.offsetWidth * 2) < 3, true, 'el doble');
```

## Accesibilidad

`horizontal-reverse` y `vertical-reverse` cambian el orden a la vista, pero no el del teclado ni el del lector de pantalla. Con botones o enlaces, ordénelos en el HTML.

## Diferencias con Polymer

Hace lo de `@polymer/iron-flex-layout` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `<style include="iron-flex">` | `static styles = [ironFlex]`, o `useLayoutClasses()` en la página |
| `@apply --layout-horizontal` | `${layout.horizontal}` dentro de una regla |
| `--layout-center-justified` | `layout.centerJustified` |

## Limitaciones

- Las clases son nombres corrientes, como `flex` o `block`: pueden chocar con las de su página. Ponga solo las que use.
- Con `useLayoutClasses()` llegan al cargar el JavaScript: hasta entonces la página está sin colocar.

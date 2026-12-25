Las letras y las sombras de Paper, para que un componente propio se vea como los demás.

## Cuándo usarlo

| Si necesita | Use |
| --- | --- |
| La letra de un título, de un texto o de una nota | `paperFontTitle`, `paperFontBody1`, `paperFontCaption` |
| Una superficie que se separa de la página | `paperMaterialElevation`, con el atributo `elevation` |
| Un `<input>` propio sin el aspecto del navegador | `paperInputSharedInputStyle` |
| Que se vea con alto contraste | `forcedFocus` y `forcedEdge` |

Son estilos de Lit: se ponen en el `styles` de un componente. Para una página corriente no hacen falta. Ahí están `paper-card` y `paper-material`, que ya los llevan.

## Uso básico

```html demo
<mi-nota>
  <span slot="titulo">Recogida</span>
  El pedido se guarda siete días.
</mi-nota>

<script type="module">
  import { LitElement, css, html } from 'lit';
  import { paperFontBody1, paperFontTitle } from '@peipers/paper-styles/typography.js';

  class MiNota extends LitElement {
    static styles = css`
      :host { display: block; ${paperFontBody1} }
      h3 { margin: 0 0 8px; ${paperFontTitle} }
    `;

    render() {
      return html`<h3><slot name="titulo"></slot></h3><slot></slot>`;
    }
  }
  customElements.define('mi-nota', MiNota);
</script>
```

```js check
const nota = stage.querySelector('mi-nota');
await until(() => nota.shadowRoot, 'definida');
equal(getComputedStyle(nota).fontSize, '14px', 'el texto');
equal(getComputedStyle(nota.shadowRoot.querySelector('h3')).fontSize, '20px', 'el título');
```

`${paperFontBody1}` va dentro de una regla. `paperMaterialElevation`, en cambio, trae reglas enteras: va suelto en la lista de `styles`.

## Ejemplos

### Las cinco alturas

```html demo
<div class="alturas">
  <mi-hoja elevation="1">1</mi-hoja>
  <mi-hoja elevation="2">2</mi-hoja>
  <mi-hoja elevation="3">3</mi-hoja>
  <mi-hoja elevation="4">4</mi-hoja>
  <mi-hoja elevation="5">5</mi-hoja>
</div>

<style>
  .alturas { display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 8px; }
</style>

<script type="module">
  import { LitElement, css, html } from 'lit';
  import { paperMaterialElevation } from '@peipers/paper-styles/paper-material-styles.js';

  class MiHoja extends LitElement {
    static styles = [
      paperMaterialElevation,
      css`:host { display: block; padding: 24px; background: #fff; }`,
    ];

    render() {
      return html`<slot></slot>`;
    }
  }
  customElements.define('mi-hoja', MiHoja);
</script>
```

```js check
const hojas = [...stage.querySelectorAll('mi-hoja')];
await until(() => hojas.at(-1).shadowRoot, 'definidas');
const sombras = new Set(hojas.map((una) => getComputedStyle(una).boxShadow));
equal(sombras.size, 5, 'cinco distintas');
equal(sombras.has('none'), false, 'todas con sombra');
```

### Otras sombras en toda la página

Los componentes de Paper leen las mismas variables: al cambiarlas cambian todos.

```html demo
<div class="suave">
  <paper-card heading="Con otra sombra">
    <div class="card-content">Más ancha y más clara.</div>
  </paper-card>
</div>

<style>
  .suave { --shadow-elevation-2dp: 0 2px 16px rgba(0, 0, 0, 0.12); }
</style>
```

```js check
const sombra = getComputedStyle(stage.querySelector('paper-card')).boxShadow;
equal(sombra, 'rgba(0, 0, 0, 0.12) 0px 2px 16px 0px', 'la nueva');
```

| Atributo | Variable de la página |
| --- | --- |
| `elevation="1"` | `--shadow-elevation-2dp` |
| `elevation="2"` | `--shadow-elevation-4dp` |
| `elevation="3"` | `--shadow-elevation-6dp` |
| `elevation="4"` | `--shadow-elevation-8dp` |
| `elevation="5"` | `--shadow-elevation-16dp` |

### Con alto contraste

El sistema quita las sombras y pinta los fondos de un solo color. `forcedEdge` dibuja entonces el borde y `forcedFocus`, el foco del teclado. En una pantalla normal no se ve nada.

```html demo
<mi-ficha tabindex="0">Con el foco, un contorno</mi-ficha>

<script type="module">
  import { LitElement, css, html } from 'lit';
  import { forcedEdge, forcedFocus } from '@peipers/paper-styles/forced-colors.js';

  class MiFicha extends LitElement {
    static styles = [
      css`
        :host { display: block; padding: 16px; box-shadow: 0 1px 4px #0006; }
        @media (forced-colors: active) {
          :host { ${forcedEdge} }
        }
      `,
      forcedFocus,
    ];

    render() {
      return html`<slot></slot>`;
    }
  }
  customElements.define('mi-ficha', MiFicha);
</script>
```

```js check
const ficha = stage.querySelector('mi-ficha');
await until(() => ficha.shadowRoot, 'definida');
const hojas = ficha.constructor.elementStyles.map((una) => una.cssText).join('');
equal(hojas.includes('CanvasText') && hojas.includes('Highlight'), true, 'las dos');
```

## Accesibilidad

- **Alto contraste.** `paperMaterialElevation` ya trae su borde. Lo demás que se distinga solo por la sombra o por el fondo necesita `forcedEdge`.
- **Tamaño de la letra.** Va en píxeles, como en Polymer: crece con el zoom del navegador, no con el tamaño de letra que se elija en él.

## Diferencias con Polymer

Los valores son los de `@polymer/paper-styles` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Mixins de `@apply`, que ya no entiende ningún navegador | Estilos de Lit que se importan |
| `--shadow-elevation-2dp` era un mixin | Es un valor de `box-shadow` |
| Todas las letras de Material, y sus clases | Las cinco que usan los componentes |
| `color.js` y `default-theme.js` | No están: cada componente trae el suyo de reserva |
| Nada para el alto contraste | `forcedEdge` y `forcedFocus` |

## Limitaciones

- No pone colores de tema. `--primary-color` y las demás se definen en la página.
- No carga la letra. Para eso está `font-roboto-local`.
- Fuera de Lit no sirve: son objetos `CSSResult`, no una hoja de estilos.

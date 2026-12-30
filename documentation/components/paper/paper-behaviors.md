Las clases de las que salen los botones y las casillas de Paper: la onda, el foco del teclado y el marcado.

## Cuándo usarlo

| Para hacer | Extienda |
| --- | --- |
| Un botón con su sombra | `PaperButtonBehavior` |
| Algo redondo, como un icono que se pulsa | `PaperInkyFocusBehavior` |
| Algo que se marca y va en un formulario | `PaperCheckedElementBehavior` |
| Cualquier otra cosa con onda | `PaperRippleBehavior` |

Antes de hacer uno, mire si ya está: `paper-button`, `paper-icon-button`, `paper-checkbox`, `paper-toggle-button`. Para poner una onda a algo que ya existe basta con `paper-ripple`.

## Uso básico

La clase pone el papel, el teclado, el foco y la onda. El componente, solo su aspecto.

```html demo
<mi-boton>Guardar</mi-boton>

<script type="module">
  import { css, html } from 'lit';
  import { PaperButtonBehavior } from '@peipers/paper-behaviors/paper-button-behavior.js';
  import { paperMaterialElevation } from '@peipers/paper-styles/paper-material-styles.js';

  class MiBoton extends PaperButtonBehavior {
    static styles = [
      paperMaterialElevation,
      css`
        :host {
          position: relative;
          display: inline-block;
          padding: 8px 24px;
          border-radius: 2px;
          background: #00796b;
          color: #fff;
          cursor: pointer;
          outline: none;
        }
      `,
    ];

    render() {
      return html`<slot></slot>`;
    }
  }
  customElements.define('mi-boton', MiBoton);
</script>
```

```js check
const boton = stage.querySelector('mi-boton');
await until(() => boton.getAttribute('elevation') === '1', 'en reposo');
equal(boton.getAttribute('role'), 'button', 'el papel');
equal(boton.tabIndex, 0, 'con el teclado');
key(boton, 'keydown', ' ');
await until(() => boton.elevation === 4, 'sube');
equal(boton.hasRipple(), true, 'y hace la onda');
key(boton, 'keyup', ' ');
await until(() => boton.elevation < 4, 'baja');
boton.blur();
```

El elemento necesita `position: relative`: la onda ocupa lo que él.

## Entrada y salida

Cada clase añade algo a la anterior:

| Clase | Extiende | Qué añade |
| --- | --- | --- |
| `IronButtonStateElement`, de `iron-behaviors` | `LitElement` | Pulsar con el ratón y el teclado, `disabled`, `toggles` y `active` |
| `PaperRippleBehavior` | `IronButtonStateElement` | La onda y `noink` |
| `PaperButtonBehavior` | `PaperRippleBehavior` | `elevation` |
| `PaperInkyFocusBehavior` | `PaperRippleBehavior` | Un círculo mientras tiene el foco del teclado |
| `PaperCheckedElementBehavior` | `PaperInkyFocusBehavior` | `checked`, `value`, `required` y el formulario |

## Ejemplos

### Una estrella que se marca

Con `PaperCheckedElementBehavior` se envía sola en un formulario, con su `name` y su `value`.

```html demo
<form id="opinion">
  <mi-estrella name="favorito" value="si" aria-label="Favorito"></mi-estrella>
  <paper-button type="submit">Guardar</paper-button>
</form>
<paper-toast id="guardado"></paper-toast>

<script type="module">
  import { css, html } from 'lit';
  import '@peipers/iron-icons';
  import {
    PaperCheckedElementBehavior,
  } from '@peipers/paper-behaviors/paper-checked-element-behavior.js';

  class MiEstrella extends PaperCheckedElementBehavior {
    static styles = css`
      :host {
        position: relative;
        display: inline-block;
        padding: 8px;
        color: #757575;
        cursor: pointer;
        outline: none;
        vertical-align: middle;
      }
      :host([checked]) { color: #b26a00; }
    `;

    render() {
      const icono = this.checked ? 'star' : 'star-border';
      return html`<iron-icon .icon=${icono}></iron-icon>`;
    }
  }
  customElements.define('mi-estrella', MiEstrella);

  const opinion = document.getElementById('opinion');
  opinion.addEventListener('submit', (event) => {
    event.preventDefault();
    const { favorito = 'no' } = Object.fromEntries(new FormData(opinion));
    document.getElementById('guardado').show(`Favorito: ${favorito}`);
  });
</script>
```

```js check
const estrella = stage.querySelector('mi-estrella');
await until(() => estrella.checked === false, 'sin marcar');
estrella.click();
await settle(estrella);
equal(estrella.getAttribute('aria-pressed'), 'true', 'se anuncia');
const datos = new FormData(stage.querySelector('form'));
equal(datos.get('favorito'), 'si', 'y se envía');
estrella.click();
equal(new FormData(stage.querySelector('form')).get('favorito'), null, 'sin marcar, no');
```

### Una onda distinta

`_createRipple` crea la onda, y `_rippleContainer` dice dónde va. Aquí, solo en el dibujo.

```html demo
<mi-fila>Solo el círculo hace la onda</mi-fila>

<script type="module">
  import { css, html } from 'lit';
  import { PaperRippleBehavior } from '@peipers/paper-behaviors/paper-ripple-behavior.js';

  class MiFila extends PaperRippleBehavior {
    static styles = css`
      :host { display: flex; align-items: center; gap: 16px; cursor: pointer; }
      .circulo {
        position: relative;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: #c5cae9;
        color: #303f9f;
      }
    `;

    get _rippleContainer() {
      return this.shadowRoot.querySelector('.circulo');
    }

    _createRipple() {
      const onda = super._createRipple();
      onda.classList.add('circle');
      onda.center = true;
      return onda;
    }

    render() {
      return html`<div class="circulo"></div><slot></slot>`;
    }
  }
  customElements.define('mi-fila', MiFila);
</script>
```

```js check
const fila = stage.querySelector('mi-fila');
await until(() => fila.shadowRoot?.querySelector('.circulo'), 'dibujada');
equal(fila.hasRipple(), false, 'hasta que hace falta, no hay onda');
fila.ensureRipple();
equal(fila.getRipple().parentElement.className, 'circulo', 'dentro del círculo');
```

### La onda de un campo que abre algo

Un campo de solo lectura que abre un panel hace la onda en todo él, como `paper-date-picker`. Va en un `.trigger`, con la onda delante.

```html demo
<mi-mesa></mi-mesa>

<script type="module">
  import { LitElement, html } from 'lit';
  import '@peipers/paper-input';
  import {
    paperFieldRipple,
    paperFieldRippleStyles,
    pressFieldRipple,
  } from '@peipers/paper-behaviors/paper-field-ripple.js';

  class MiMesa extends LitElement {
    static styles = paperFieldRippleStyles;

    pulsa(event) {
      pressFieldRipple(this.shadowRoot.querySelector('paper-ripple'), event);
    }

    render() {
      return html`
        <div class="trigger" @pointerdown=${this.pulsa}>
          ${paperFieldRipple(false)}
          <paper-input label="Mesa" value="Terraza, 4" readonly></paper-input>
        </div>
      `;
    }
  }
  customElements.define('mi-mesa', MiMesa);
</script>
```

```js check
const mesa = stage.querySelector('mi-mesa');
await until(() => mesa.shadowRoot?.querySelector('paper-ripple'), 'dibujada');
const onda = mesa.shadowRoot.querySelector('paper-ripple');
const campo = mesa.shadowRoot.querySelector('paper-input');
equal(onda.offsetWidth, campo.offsetWidth, 'ocupa el campo');
equal(onda.getAttribute('aria-hidden'), 'true', 'y no se anuncia');
```

## Casos límite

- **Sin `render()`.** La onda se mete en el shadow root. Si no lo hay, no sale, y lo demás funciona.
- **Con un control dentro.** Pulsar un enlace o un botón que esté dentro no pulsa el elemento.
- **Deshabilitado.** No hace onda ni recibe el foco. Al volver a habilitarlo recupera el `tabindex` que tenía.
- **`validator`.** Recibe lo que se enviaría: `value` si está marcado y, si no, `null`.

## Accesibilidad

- **Papel.** Es `button`, salvo que el elemento lleve otro `role`. Con `toggles` se anuncia con `aria-pressed`; con otro papel, cambie `aria-active-attribute`: para `role="checkbox"`, `aria-checked`.
- **Nombre.** Lo da el texto que lleve dentro. Si solo lleva un dibujo, póngale `aria-label`.
- **Teclado.** Intro y espacio pulsan.
- **Foco.** `PaperInkyFocusBehavior` lo enseña con el círculo, y `PaperButtonBehavior` con la sombra. Con los colores forzados del sistema no se ven: añada `forcedFocus`, de `paper-styles`.

## Dependencias

- `iron-behaviors`: pulsar, el foco y ser un campo de formulario.
- `iron-validatable-behavior`: `validator` e `invalid`.
- `paper-ripple`: la onda.

## Diferencias con Polymer

Hacen lo de `@polymer/paper-behaviors` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Objetos que se ponían en la lista `behaviors` | Clases que se extienden |
| Se podían juntar varios a la vez | Cada clase ya lleva los anteriores |
| Para enviarlo en un `<form>` hacía falta `iron-form` | Se envía solo |
| `iron-checked-element-behavior`, aparte | Dentro de `PaperCheckedElementBehavior` |
| Sin nada para la onda de un campo | `paperFieldRipple` y `pressFieldRipple` |

## Limitaciones

- Hacen falta Lit y una clase que extienda. A un elemento ya hecho no se le pueden añadir.
- No traen aspecto: ni color, ni borde, ni letra.
- `_rippleContainer`, `_createRipple` y los demás que empiezan por `_` son para quien extiende la clase. Desde fuera no se usan.

Lo que comparten por dentro los componentes de Paper: pulsar, ser un campo de formulario, enlazarse por `id` y calzar unos dentro de otros.

## Cuándo usarlo

Para hacer un componente que se porte como los de Paper. En una página no hace falta.

Cada parte se importa de su archivo, para llevarse solo lo que se usa:

| Archivo | Para |
| --- | --- |
| `iron-button-state.js` | Algo que se pulsa, con ratón, dedo o teclado |
| `iron-control-state.js` | Saber si tiene el foco, y quitarlo del teclado al deshabilitarlo |
| `iron-form-field.js` | Un control que se envía y se comprueba con su `<form>` |
| `implicit-submit.js` | Que Intro envíe el formulario |
| `element-link.js` | Enlazarse con otra pieza por su `id`, aunque llegue tarde |
| `composition.js`, `row-action.js` | Distinguir una fila de un rótulo, un divisor o un botón de dentro |
| `item-link.js` | Que una fila sea un enlace |
| `helper-slot.js` | Admitir un rótulo o una insignia dentro de algo que no enseña su contenido |
| `open-layers.js`, `wheel-pager.js` | Saber si hay algo abierto encima, y pasar páginas con la rueda |
| `template-stamp.js` | Las plantillas con `[[item.nombre]]` |
| `cached-request.js` | Pedir a través de un `iron-cache` |
| `fold-text.js`, `lists.js`, `locale.js`, `reduced-motion.js` | Comparar textos sin tildes, partir listas, saber el idioma y si se pide menos movimiento |

## Uso básico

`IronButtonStateElement` es la base de algo que se pulsa. Con `toggles`, cada pulsación cambia `active`.

```html demo
<mi-estrella toggles aria-label="Favorita"></mi-estrella>

<script type="module">
  import { css, html } from 'lit';
  import { IronButtonStateElement } from '@peipers/iron-behaviors/iron-button-state.js';
  import '@peipers/iron-icon';
  import '@peipers/iron-icons';

  class MiEstrella extends IronButtonStateElement {
    static styles = css`
      :host { display: inline-block; padding: 12px; cursor: pointer; }
      :host([active]) { color: #ff4081; }
    `;
    render() { return html`<iron-icon icon="star"></iron-icon>`; }
  }
  customElements.define('mi-estrella', MiEstrella);
</script>
```

```js check
const estrella = stage.querySelector('mi-estrella');
await settle(estrella);
equal(estrella.getAttribute('role'), 'button', 'se anuncia como botón');
estrella.click();
await until(() => estrella.getAttribute('aria-pressed') === 'true', 'queda activa');
estrella.click();
await until(() => estrella.getAttribute('aria-pressed') === 'false', 'y vuelve');
```

## Ejemplos

### Un campo de formulario propio

Con `IronFormFieldMixin` el control se envía, se restablece y se deshabilita con su formulario. `_syncForm()` dice qué se envía.

```html demo
<form id="opinion">
  <mi-nota-pedido name="nota"></mi-nota-pedido>
  <paper-button raised type="submit">Enviar</paper-button>
</form>
<paper-chip id="enviado">Sin enviar</paper-chip>

<script type="module">
  import { LitElement, html } from 'lit';
  import { IronFormFieldMixin } from '@peipers/iron-behaviors/iron-form-field.js';
  import '@peipers/paper-slider';
  import '@peipers/paper-button';
  import '@peipers/paper-chip';

  class MiNotaPedido extends IronFormFieldMixin(LitElement) {
    static properties = {
      name: { reflect: true }, value: { type: Number }, disabled: { type: Boolean },
    };
    constructor() { super(); this.value = 3; }

    _syncForm() { this._internals.setFormValue(String(this.value)); }
    formResetCallback() { this.value = 3; }
    updated() { this._syncForm(); }

    render() {
      return html`<paper-slider min="1" max="5" pin aria-label="Nota"
        .value=${this.value} ?disabled=${this._isDisabled}
        @change=${(event) => { this.value = event.target.value; }}></paper-slider>`;
    }
  }
  customElements.define('mi-nota-pedido', MiNotaPedido);

  document.getElementById('opinion').addEventListener('submit', (event) => {
    event.preventDefault();
    const datos = new FormData(event.target);
    document.getElementById('enviado').textContent = `nota = ${datos.get('nota')}`;
  });
</script>
```

```js check
const form = stage.querySelector('form');
const nota = stage.querySelector('mi-nota-pedido');
await settle(nota);
equal(new FormData(form).get('nota'), '3', 'se envía');
nota.value = 5;
await settle(nota);
form.requestSubmit();
equal(stage.querySelector('paper-chip').textContent, 'nota = 5', 'con el nuevo valor');
form.reset();
equal(nota.value, 3, 'y se restablece');
```

### Seguir a otra pieza

`ElementLink` lee una propiedad de otro elemento y avisa cuando cambia. Es lo que hay detrás de `for`, `from` y los demás atributos con un `id`.

```html demo
<paper-input id="nombre-ruta" label="Nombre de la ruta"></paper-input>
<mi-titulo from="nombre-ruta"></mi-titulo>

<script type="module">
  import { LitElement, html } from 'lit';
  import { ElementLink } from '@peipers/iron-behaviors/element-link.js';
  import '@peipers/paper-input';

  class MiTitulo extends LitElement {
    static properties = { from: {}, texto: { state: true } };
    enlace = new ElementLink(this, (valor) => { this.texto = valor; });

    updated(cambios) {
      if (cambios.has('from')) this.enlace.connect(this.from);
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      this.enlace.disconnect();
    }
    render() { return html`Ruta: ${this.texto || 'sin nombre'}`; }
  }
  customElements.define('mi-titulo', MiTitulo);
</script>
```

```js check
const titulo = stage.querySelector('mi-titulo');
const dice = () => titulo.shadowRoot.textContent;
const campo = stage.querySelector('paper-input');
await until(() => dice() === 'Ruta: sin nombre', 'vacío');
campo.value = 'Faro';
await until(() => dice() === 'Ruta: Faro', 'lo sigue');
campo.value = '';
```

## Accesibilidad

`IronButtonStateElement` pone `role="button"`, lo mete en el orden del teclado y atiende Intro y Espacio. El nombre lo pone usted, con su contenido o con `aria-label`.

`IronFormFieldMixin` deja en `_pageName` el nombre que le da la página: páselo al control de dentro, que es el que se anuncia.

## Diferencias con Polymer

Dos de sus archivos vienen de `@polymer/iron-behaviors` 3. Los demás son propios de Paper.

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronButtonState` se añadía a una lista | La clase `IronButtonStateElement` se extiende |
| `Polymer.IronControlState` se añadía a una lista | El controlador `IronControlState` se crea en el constructor |
| `IronFormElementBehavior`, en otro paquete | `IronFormFieldMixin`, con el formulario del navegador |

## Limitaciones

- Lo que empieza por `_` es para la clase que lo extiende, no para la página.
- Está hecho para los componentes de Paper: puede cambiar más que ellos de una versión a otra.

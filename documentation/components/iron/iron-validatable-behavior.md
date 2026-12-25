Da a un componente `invalid`, `validator` y `validate()`: lo que tienen en común los campos que se pueden comprobar.

## Cuándo usarlo

Para hacer un control propio que tenga que valer.

| Si hace falta | Es mejor |
| --- | --- |
| Una regla para un campo de Paper | `iron-validator-behavior`, o su atributo `pattern` |
| Que el control se envíe con un formulario | Este, con `IronFormFieldMixin` de `iron-behaviors` |

## Uso básico

La regla se escribe en `_getValidity()`. `validate()` la aplica, pone `invalid` y dice si vale.

```html demo
<mi-dado id="dado"></mi-dado>
<paper-button id="comprueba" raised>Comprobar</paper-button>

<script type="module">
  import { LitElement, css, html } from 'lit';
  import { IronValidatableMixin } from '@peipers/iron-validatable-behavior';
  import '@peipers/paper-button';

  class MiDado extends IronValidatableMixin(LitElement) {
    static properties = { value: { type: Number } };
    static styles = css`
      :host { display: block; margin-bottom: 16px; }
      :host([invalid]) { color: #b00020; }
    `;
    constructor() { super(); this.value = 7; }

    _getValidity(valor) { return valor >= 1 && valor <= 6; }

    render() {
      return html`Ha salido un ${this.value}${this.invalid ? '. No puede ser' : ''}`;
    }
  }
  customElements.define('mi-dado', MiDado);

  document.getElementById('comprueba').addEventListener('click', () => {
    document.getElementById('dado').validate();
  });
</script>
```

```js check
const dado = stage.querySelector('mi-dado');
stage.querySelector('paper-button').click();
equal(dado.hasAttribute('invalid'), true, 'no vale');
dado.value = 4;
equal(dado.validate(), true, 'vale');
equal(dado.invalid, false, 'y se quita la marca');
dado.value = 7;
```

## Configuración

`validator` dice con qué se comprueba, además de la regla propia:

| Es | Cómo se da |
| --- | --- |
| El nombre de un validador de la página | El atributo `validator="mi-validador"` |
| Una función que recibe el valor | La propiedad `validator` |
| Un objeto con `validate()` | La propiedad `validator` |

Si la clase redefine `_getValidity()`, `validator` cuenta solo si ella llama a `_passesValidator(valor)`.

## Ejemplos

### Una función

```html demo
<mi-clave id="clave" value="gato"></mi-clave>
<paper-chip id="vale-clave"></paper-chip>

<script type="module">
  import { LitElement, html } from 'lit';
  import { IronValidatableMixin } from '@peipers/iron-validatable-behavior';
  import '@peipers/paper-chip';

  class MiClave extends IronValidatableMixin(LitElement) {
    static properties = { value: {} };
    render() { return html`${this.value}`; }
  }
  customElements.define('mi-clave', MiClave);

  const clave = document.getElementById('clave');
  clave.validator = (valor) => valor.length >= 8;
  const texto = clave.validate() ? 'Vale' : 'Es corta';
  document.getElementById('vale-clave').textContent = texto;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Es corta', 'tiene cuatro letras');
equal(stage.querySelector('mi-clave').getAttribute('aria-invalid'), 'true', 'y se anuncia');
```

## Casos límite

- **Sin regla.** Todo vale.
- **El nombre de un validador que no está.** También vale todo. `hasValidator()` dice si está.
- **`validate(valor)`.** Comprueba ese valor en lugar del que tiene.
- **La página pone `invalid`.** Se queda hasta que ella lo quite o se llame a `validate()`.

## Accesibilidad

Pone `aria-invalid="true"`. Para que se lea, el elemento necesita un papel que lo admita, como `textbox` o `radiogroup`. El porqué lo tiene que decir el componente.

## Encaja con

- `paper-checkbox`: recibe el valor si está marcada. <!-- prueba: casilla con validador: recibe el valor solo si está marcada y cuenta en el formulario -->
- `paper-input` e `iron-input`: aceptan el validador por su nombre. <!-- prueba: iron-input y paper-input aceptan el validador por nombre -->
- `paper-textarea`: lo mismo. <!-- prueba: paper-textarea acepta el validador por nombre -->
- `paper-dropdown-menu-multi`: recibe los textos elegidos. <!-- prueba: paper-dropdown-menu-multi: el validador recibe los textos elegidos -->

## Dependencias

- `iron-meta`: encontrar un validador por su nombre.

## Diferencias con Polymer

Hace lo de `@polymer/iron-validatable-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronValidatableBehavior` se añadía a una lista | `IronValidatableMixin(LitElement)` |
| `validator` era un nombre | También una función o un objeto |

## Limitaciones

- `validate()` responde en el momento: no espera a un servidor. Para eso, ponga `invalid` cuando llegue la respuesta.
- No comprueba solo mientras se escribe: eso lo decide cada componente.

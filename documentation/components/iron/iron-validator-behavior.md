Convierte un componente en una regla que los campos usan por su nombre, con `validator`.

## Cuándo usarlo

Cuando la misma regla sirve para varios campos, o hay que ponerla solo con marcado.

| Si la regla es | Es mejor |
| --- | --- |
| Obligatorio, un largo o un patrón | `required`, `minlength` o `pattern` del campo |
| De un solo campo | Una función en su propiedad `validator` |
| Cosa del servidor | Poner `invalid` cuando responda |

## Uso básico

La clase dice en `validate()` si el valor vale. El campo la nombra por su etiqueta.

```html demo
<mi-par></mi-par>
<paper-input label="Un número par" validator="mi-par" auto-validate
  error-message="Tiene que ser par"></paper-input>

<script type="module">
  import { LitElement } from 'lit';
  import { IronValidatorMixin } from '@peipers/iron-validator-behavior';
  import '@peipers/paper-input';

  class MiPar extends IronValidatorMixin(LitElement) {
    validate(valor) { return Number(valor) % 2 === 0; }
  }
  customElements.define('mi-par', MiPar);
</script>
```

```js check
const campo = stage.querySelector('paper-input');
type(campo, '7');
await until(() => campo.invalid, 'el siete, no');
type(campo, '8');
await until(() => !campo.invalid, 'el ocho, sí');
type(campo, '');
```

## Ejemplos

### Que dos campos digan lo mismo

La regla puede mirar otra parte de la página.

```html demo
<mi-repetido></mi-repetido>
<paper-input id="correo-a" label="Correo"></paper-input>
<paper-input id="correo-b" label="Repita el correo" validator="mi-repetido"
  auto-validate error-message="No es el mismo"></paper-input>

<script type="module">
  import { LitElement } from 'lit';
  import { IronValidatorMixin } from '@peipers/iron-validator-behavior';

  class MiRepetido extends IronValidatorMixin(LitElement) {
    validate(valor) {
      return valor === document.getElementById('correo-a').value;
    }
  }
  customElements.define('mi-repetido', MiRepetido);
</script>
```

```js check
const [uno, otro] = stage.querySelectorAll('paper-input');
type(uno, 'ana@ejemplo.com');
type(otro, 'ana@ejemplo');
await until(() => otro.invalid, 'aún no');
type(otro, 'ana@ejemplo.com');
await until(() => !otro.invalid, 'ya es el mismo');
type(uno, '');
type(otro, '');
```

## Casos límite

- **No está en la página.** El campo da todo por bueno: ponga la etiqueta, además de definirla.
- **Llega después que el campo.** Sirve desde que está.
- **Está dos veces.** Cuenta la última.
- **Sin redefinir `validate()`.** Todo vale.

## Accesibilidad

No se ve ni se anuncia. El motivo lo da el campo, con `error-message`.

## Encaja con

- `paper-input`: lo usa por su nombre. <!-- prueba: un campo lo usa por su nombre -->

## Dependencias

- `iron-meta`: guardar la regla con su nombre.
- `iron-validatable-behavior`: la forma que tiene un validador.

## Diferencias con Polymer

Hace lo de `@polymer/iron-validator-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronValidatorBehavior` se añadía a una lista | `IronValidatorMixin(LitElement)` |
| Había que ocultar la etiqueta | Se oculta sola |

## Limitaciones

- Hay una regla por etiqueta para toda la página.
- Responde en el momento: no espera a un servidor.

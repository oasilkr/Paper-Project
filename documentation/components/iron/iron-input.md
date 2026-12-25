Envuelve un `<input>` corriente: avisa de cada cambio, impide escribir lo que no se admite y lo valida. Es lo que llevan por dentro los campos de Paper.

## Demostración

```html playground allowed-pattern=[0-9]|[a-z]|[A-Z] plain auto-validate invalid
<iron-input allowed-pattern="[0-9]">
  <input aria-label="Código postal" placeholder="Solo números" maxlength="5">
</iron-input>
```

## Cuándo usarlo

| Si quiere | Es mejor |
| --- | --- |
| Un campo con su etiqueta, su línea y su error | `paper-input` |
| El mismo aspecto con un `<input>` suyo | `paper-input-container` con `iron-input` |
| Un `<input>` sin aspecto, para hacer un componente | `iron-input` |
| Un `<textarea>` que crece | `iron-autogrow-textarea` |

## Uso básico

```html demo
<iron-input id="edad" allowed-pattern="[0-9]">
  <input aria-label="Edad" maxlength="3">
</iron-input>
<paper-chip id="dicho">Sin escribir</paper-chip>

<script type="module">
  import '@peipers/iron-input';
  import '@peipers/paper-chip';

  const dicho = document.getElementById('dicho');
  const edad = document.getElementById('edad');
  edad.addEventListener('bind-value-changed', (event) => {
    dicho.textContent = event.detail.value || 'Sin escribir';
  });
</script>
```

```js check
const campo = stage.querySelector('input');
type(campo, '42');
equal(stage.querySelector('iron-input').bindValue, '42', 'el valor');
equal(stage.querySelector('paper-chip').textContent, '42', 'y lo dice');
type(campo, '4a');
equal(campo.value, '42', 'lo que no vale no entra');
```

El `<input>` lo pone usted, con sus atributos de siempre. `bind-value` es su valor: al escribir cambia, y al cambiarlo se escribe.

## Ejemplos

### Con el aspecto de Paper

```html demo
<paper-input-container style="max-width: 260px">
  <label slot="label" for="matricula">Matrícula</label>
  <iron-input slot="input" allowed-pattern="[A-Z0-9]">
    <input id="matricula" maxlength="7" autocapitalize="characters">
  </iron-input>
</paper-input-container>

<script type="module">
  import '@peipers/paper-input/paper-input-container.js';
</script>
```

```js check
const campo = stage.querySelector('input');
type(campo, '1234BCD');
equal(stage.querySelector('iron-input').bindValue, '1234BCD', 'mayúsculas y números');
type(campo, '1234bcd');
equal(campo.value, '1234BCD', 'las minúsculas, no');
equal(getComputedStyle(campo).borderTopWidth, '0px', 'sin el marco del navegador');
```

La línea, la etiqueta y el error son del contenedor. Al `<input>` le quita su marco él solo, con `plain`.

### Validarlo

Primero mira lo que pide el `<input>`: `required`, `pattern`, `type`. Después, `validator`: una función, un objeto o el nombre de un validador registrado.

```html demo
<iron-input id="par" auto-validate>
  <input aria-label="Un número par" required pattern="[0-9]+">
</iron-input>
<paper-chip id="vale">Escriba un número par</paper-chip>

<script type="module">
  const par = document.getElementById('par');
  par.validator = (valor) => Number(valor) % 2 === 0;
  par.addEventListener('iron-input-validate', () => {
    const dice = par.invalid ? 'No es par' : 'Vale';
    document.getElementById('vale').textContent = dice;
  });
</script>
```

```js check
const campo = stage.querySelector('input');
const dice = () => stage.querySelector('paper-chip').textContent;
type(campo, '7');
equal(dice(), 'No es par', 'lo dice el validador');
type(campo, 'x');
equal(dice(), 'No es par', 'lo dice el input');
type(campo, '8');
equal(dice(), 'Vale', 'bien');
```

### En un formulario

El `<input>` está en la página, así que el formulario lo envía y lo restablece como a cualquiera.

```html demo
<form id="pedido">
  <iron-input allowed-pattern="[0-9]">
    <input name="cajas" value="2" aria-label="Cajas">
  </iron-input>
  <paper-button type="reset">Como estaba</paper-button>
</form>
```

```js check
const formulario = stage.querySelector('form');
type(stage.querySelector('input'), '15');
equal(new FormData(formulario).get('cajas'), '15', 'se envía');
stage.querySelector('paper-button').click();
const suyo = stage.querySelector('iron-input');
await until(() => suyo.bindValue === '2', 'vuelve al del principio');
```

## Anatomía

```html anatomy
<iron-input style="padding: 6px; outline: 1px dashed #9e9e9e">
  <input aria-label="Código" value="28004" style="width: 160px">
</iron-input>
```

1. **Envoltorio** (`:host`, izquierda): ocupa lo que el `<input>`. No se ve; aquí lleva una línea para señalarlo.
2. **Campo** (`input`, derecha): suyo, con el aspecto que le dé.

## Estructura interna

```html structure
<slot></slot>
```

## Estilos internos

<!-- css :host -->

Con `plain`, el control no lleva marco y toma la letra de donde está:

<!-- css :host([plain]) ::slotted(input), :host([plain]) ::slotted(textarea) -->

## Personalización

No tiene aspecto propio. El `<input>` se cambia con el CSS de la página, y el error se ve en el atributo `invalid`:

```html demo
<style>
  .llano input { border: 0; border-bottom: 1px solid #757575; font: inherit; }
  .llano[invalid] input { border-bottom: 2px solid #db4437; }
</style>

<iron-input class="llano" auto-validate>
  <input type="email" aria-label="Correo" value="ana@">
</iron-input>
```

```js check
const campo = stage.querySelector('input');
type(campo, 'ana');
equal(getComputedStyle(campo).borderBottomWidth, '2px', 'no es un correo');
type(campo, 'ana@example.com');
equal(getComputedStyle(campo).borderBottomWidth, '1px', 'ya sí');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Escribiendo | La persona | El texto | `bindValue` y `bind-value-changed` | Lo de cualquier campo |
| Rechazado | Una letra que no cumple `allowed-pattern` | No se escribe | `iron-announce` | Que no se admite, y cuál |
| Sin marco | `plain`, o estar en `paper-input-container` | El `<input>`, sin borde ni fondo | — | — |
| No válido | `validate()`, `auto-validate` o la página | Nada: lo decide usted | `invalid` e `invalid-changed` | — |

## Accesibilidad

- **Nombre.** Es el del `<input>`: póngale un `<label>` o `aria-label`.
- **Lo que se rechaza.** Lo dice en voz alta, en el idioma de la página. Quien no ve la pantalla sabe por qué no se ha escrito.
- **Foco.** Con `plain` el `<input>` no señala que tiene el foco: señálelo en lo que lo envuelve.
- **El error.** Pone `aria-invalid` en el envoltorio, no en el `<input>`. Si hace un campo propio, páselo también al `<input>` y escriba el porqué al lado.

## Encaja con

- `paper-input-container`: se ve igual que un `<input>` puesto directamente. <!-- prueba: en un paper-input-container, el control dentro de iron-input se ve como uno suelto -->
- `paper-input`: el mismo validador, por su nombre, vale para los dos. <!-- prueba: iron-input y paper-input aceptan el validador por nombre -->
- `iron-a11y-announcer`: lee lo que se rechaza. <!-- prueba: el anunciador compartido escribe el texto pedido -->
- `<form>`: al restablecerlo, su valor vuelve también. <!-- prueba: al restablecer el formulario, bindValue vuelve con el input; si se anula, no -->

## Dependencias

- `iron-validatable-behavior`: `invalid`, `validator` y `validate()`.
- `iron-a11y-announcer`: lo que se lee al rechazar algo.
- `iron-behaviors`: saber en qué idioma está la página.

## Diferencias con Polymer

Hace lo de `@polymer/iron-input` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Miraba las teclas pulsadas | Mira lo que se va a escribir: también vale en un teléfono |
| Lo rechazado se leía en inglés | En el idioma de la página |
| Al restablecer el formulario se quedaba con el valor de antes | Vuelve con el `<input>` |
| En `paper-input-container` el aspecto del `<input>` lo ponía cada página, con `@apply` | Lo toma solo |
| `validator` era un nombre | También una función o un objeto |

## Limitaciones

- Solo cuida de un `<input>` o un `<textarea>`, y tiene que ser hijo suyo.
- `allowed-pattern` mira letra a letra. Para el texto entero use `pattern` o `validator`.
- Con `type="file"` el valor se puede leer, pero no poner.

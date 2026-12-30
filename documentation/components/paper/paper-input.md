Un campo de texto con la etiqueta dentro, que sube al escribir. Trae también el de varias líneas y el marco, para vestir igual un control propio.

## Demostración

```html playground label placeholder error-message type=email|password|number|date|file allowed-pattern=[0-9]|[a-z] pattern=[0-9]+|[A-Za-z]{3} maxlength=10|40 char-counter outlined no-label-float always-float-label required auto-validate invalid readonly disabled --paper-input-container-focus-color --paper-input-container-color --paper-input-container-input-color --paper-input-container-invalid-color
<paper-input label="Nombre"></paper-input>
```

El de varias líneas crece al escribir.

```html playground label placeholder error-message rows=2|4 max-rows=3|6 maxlength=40|200 char-counter outlined no-label-float always-float-label required auto-validate invalid readonly disabled --paper-input-container-focus-color --paper-input-container-color --paper-input-container-input-color --paper-input-container-invalid-color
<paper-textarea label="Notas"></paper-textarea>
```

## Cuándo usarlo

| Etiqueta | Para |
| --- | --- |
| `paper-input` | Un dato corto: un nombre, un correo, un precio |
| `paper-textarea` | Un texto que puede pasar de una línea |
| `paper-input-container` | Un control propio que tiene que verse como los demás campos |

| Si hace falta | Es mejor |
| --- | --- |
| Elegir de una lista | `paper-dropdown-menu`, o `paper-autocomplete` si es larga |
| Una fecha o una hora | `paper-date-picker` o `paper-timepicker` |
| Un número dentro de unos límites, a ojo | `paper-slider`, con `editable` si hay que afinar |
| Buscar | `paper-search` |

La etiqueta dice qué se pide y se queda a la vista. `placeholder` es un ejemplo, y no la sustituye.

## Uso básico

```html demo
<paper-input label="Nombre"></paper-input>

<script type="module">
  import '@peipers/paper-input';
</script>
```

```js check
const campo = stage.querySelector('paper-input');
const avisos = [];
for (const aviso of ['value-changed', 'input', 'change']) {
  campo.addEventListener(aviso, () => avisos.push(`${aviso} «${campo.value}»`));
}
type(campo, 'Ana');
await settle(campo);
equal(avisos[0], 'value-changed «Ana»', 'el valor va por delante');
equal(avisos.includes('input «Ana»'), true, 'y en `input` ya está');
```

Las otras dos etiquetas se importan aparte:

| Etiqueta | Se importa con |
| --- | --- |
| `paper-textarea` | `@peipers/paper-input/paper-textarea.js` |
| `paper-input-container` | `@peipers/paper-input/paper-input-container.js`; las otras dos ya la traen |

## Ejemplos

### Validar y decir por qué

`required`, `pattern`, `min`, `minlength` y `type` funcionan como en un `<input>`. El motivo lo pone `error-message`: sin él, el campo se queda en rojo y nada más. Con `auto-validate` se comprueba al escribir y al salir; sin él, al enviar el formulario o con `validate()`.

```html demo
<paper-input
  label="Código, tres letras"
  pattern="[A-Za-z]{3}"
  required
  auto-validate
  error-message="Escriba tres letras"
></paper-input>
```

```js check
const codigo = stage.querySelector('paper-input');
type(codigo, 'ab');
await until(() => codigo.invalid, 'con dos, no');
equal(codigo.validity.patternMismatch, true, 'por la forma');
const error = () => codigo.shadowRoot.querySelector('paper-input-error');
await until(() => error().offsetHeight > 0, 'y sale el mensaje');
type(codigo, 'abc');
await until(() => !codigo.invalid, 'con tres, sí');
```

### Una comprobación propia

`validator` es una función que recibe lo escrito y dice si vale.

```html demo
<paper-input id="usuario" label="Usuario" auto-validate
  error-message="Ese nombre ya está cogido"></paper-input>

<script type="module">
  const cogidos = ['ana', 'luis'];
  const usuario = document.getElementById('usuario');
  usuario.validator = (texto) => !cogidos.includes(texto.toLowerCase());
</script>
```

```js check
const usuario = stage.querySelector('paper-input');
await until(() => usuario.validator, 'puesta');
type(usuario, 'Ana');
await until(() => usuario.invalid, 'cogido');
type(usuario, 'Eva');
await until(() => !usuario.invalid, 'libre');
```

### Solo ciertos caracteres, y contarlos

`allowed-pattern` no deja entrar los demás, tampoco al pegar. `maxlength` corta, y `char-counter` dice cuánto queda.

```html demo
<paper-input
  label="Teléfono"
  type="tel"
  allowed-pattern="[0-9]"
  maxlength="9"
  char-counter
></paper-input>
```

```js check
const telefono = stage.querySelector('paper-input');
const contador = telefono.shadowRoot.querySelector('paper-input-char-counter');
type(telefono, '600123');
const cuenta = () => contador.shadowRoot.textContent.trim();
await until(() => cuenta() === '6/9', 'seis de nueve');
const letra = new InputEvent('beforeinput', {
  inputType: 'insertText', data: 'x', bubbles: true, cancelable: true,
});
equal(telefono.nativeInput.dispatchEvent(letra), false, 'una letra no entra');
```

### Antes y después

`prefix` y `suffix` admiten un texto, un icono o un botón.

```html demo
<paper-input label="Precio" type="number" value="25">
  <span slot="prefix">$</span>
  <span slot="suffix">USD</span>
</paper-input>
<paper-input id="clave" label="Contraseña" type="password" value="secreta">
  <iron-icon slot="prefix" icon="lock"></iron-icon>
  <paper-icon-button slot="suffix" icon="visibility" alt="Ver la contraseña">
  </paper-icon-button>
</paper-input>

<script type="module">
  const clave = document.getElementById('clave');
  const ver = clave.querySelector('paper-icon-button');
  ver.addEventListener('click', () => {
    const oculta = clave.type === 'password';
    clave.type = oculta ? 'text' : 'password';
    ver.icon = oculta ? 'visibility-off' : 'visibility';
    ver.alt = oculta ? 'Ocultar la contraseña' : 'Ver la contraseña';
  });
</script>
```

```js check
const clave = stage.querySelector('#clave');
const ver = clave.querySelector('paper-icon-button');
ver.click();
await until(() => clave.nativeInput.type === 'text', 'a la vista');
equal(clave.value, 'secreta', 'sin perder lo escrito');
ver.click();
await until(() => clave.nativeInput.type === 'password', 'y oculta');
```

### Con borde

```html demo
<paper-input outlined label="Correo" type="email"></paper-input>
<paper-input outlined no-label-float label="Buscar en la lista"></paper-input>
<paper-textarea outlined label="Comentario" rows="2"></paper-textarea>
```

```js check
const [correo] = stage.querySelectorAll('paper-input');
const marco = correo.shadowRoot.querySelector('paper-input-container');
equal(Boolean(marco.shadowRoot.querySelector('.outline')), true, 'el borde');
```

### Varias líneas

`rows` es lo que mide como poco, y `max-rows` hasta dónde crece; después se desplaza.

```html demo
<paper-textarea
  label="Motivo de la devolución"
  max-rows="4"
  maxlength="200"
  char-counter
></paper-textarea>
```

```js check
const motivo = stage.querySelector('paper-textarea');
const alto = () => motivo.offsetHeight;
const uno = alto();
type(motivo, 'a\nb\nc');
await until(() => alto() > uno, 'crece');
type(motivo, 'a\nb\nc\nd');
await settle(motivo);
await wait(50);
const cuatro = alto();
type(motivo, 'a\nb\nc\nd\ne\nf\ng');
await settle(motivo);
await wait(50);
equal(alto(), cuatro, 'hasta cuatro');
type(motivo, '');
```

### Un control propio, con el mismo marco

```html demo
<paper-input-container always-float-label auto-validate>
  <label slot="label" for="matricula">Matrícula</label>
  <input slot="input" id="matricula" pattern="[0-9]{4} ?[A-Z]{3}">
  <paper-input-error slot="add-on">Cuatro cifras y tres letras</paper-input-error>
</paper-input-container>
```

```js check
const marco = stage.querySelector('paper-input-container');
const matricula = stage.querySelector('input');
const pone = (texto) => {
  matricula.value = texto;
  matricula.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
};
pone('12');
await until(() => marco.invalid, 'le faltan');
pone('1234 BCD');
await until(() => !marco.invalid, 'entera');
```

### En un formulario

Con `name` envía su valor, e Intro envía el formulario. Si alguno no vale, no se envía: se marcan y el foco va al primero.

```html demo
<form id="contacto">
  <paper-input label="Nombre" name="nombre" required
    error-message="Escriba su nombre"></paper-input>
  <paper-input label="Correo" name="correo" type="email" required
    error-message="Escriba un correo, como ana@ejemplo.com"></paper-input>
  <paper-textarea label="Mensaje" name="mensaje"></paper-textarea>
  <p><paper-button type="submit" raised>Enviar</paper-button></p>
</form>
<paper-toast id="enviado"></paper-toast>

<script type="module">
  const contacto = document.getElementById('contacto');
  contacto.addEventListener('submit', (event) => {
    event.preventDefault();
    const { nombre } = Object.fromEntries(new FormData(contacto));
    document.getElementById('enviado').show(`Enviado. Gracias, ${nombre}.`);
  });
</script>
```

```js check
const [nombre, correo] = stage.querySelectorAll('paper-input');
const aviso = stage.querySelector('paper-toast');
stage.querySelector('paper-button').click();
await until(() => nombre.invalid && correo.invalid, 'vacíos, no');
nombre.value = 'Ana';
correo.value = 'ana@ejemplo.com';
stage.querySelector('paper-button').click();
await until(() => aviso.opened, 'llenos, sí');
equal(aviso.text, 'Enviado. Gracias, Ana.', 'con su valor');
aviso.close();
```

## Anatomía

```html anatomy
<paper-input label="Precio" value="25000" invalid char-counter maxlength="5"
  error-message="Es demasiado" style="width: 240px">
  <span slot="prefix">$</span>
  <span slot="suffix">USD</span>
</paper-input>
```

1. **Etiqueta** (`::part(label)`, arriba): sube cuando hay algo escrito, y queda a tres cuartos de su tamaño.
2. **Antes** (`slot[name=prefix]`, izquierda): un símbolo o un icono.
3. **Lo escrito** (`::part(input)`, arriba): un `<input>` de verdad.
4. **Después** (`slot[name=suffix]`, derecha): una unidad o un botón.
5. **Error** (`::part(error)`, izquierda): abre su sitio al salir y lo devuelve al irse.
6. **Contador** (`::part(char-counter)`, derecha): lo escrito y lo que cabe.

## Estructura interna

```html structure
<paper-input-container part="container">
  <slot name="prefix" slot="prefix"></slot>
  <label id="label" part="label" for="input" slot="label"></label>
  <iron-input slot="input" class="input-element">
    <input id="input" part="input">
  </iron-input>
  <slot name="suffix" slot="suffix"></slot>
  <!-- con error-message -->
  <paper-input-error id="error" part="error" slot="add-on"></paper-input-error>
  <!-- con char-counter -->
  <paper-input-char-counter id="char-counter" part="char-counter" slot="add-on">
  </paper-input-char-counter>
</paper-input-container>
<slot class="helpers"></slot>
```

El de varias líneas lleva un `iron-autogrow-textarea` en lugar del `iron-input`, y no tiene `prefix` ni `suffix`.

El marco es el mismo en los dos:

```html structure paper-input-container
<div class="floated-label-placeholder"></div>
<div class="input-wrapper" part="input-wrapper">
  <!-- con outlined -->
  <fieldset class="outline" part="outline"></fieldset>
  <span class="prefix"><slot name="prefix"></slot></span>
  <div class="input-content">
    <slot name="label"></slot>
    <slot name="input"></slot>
  </div>
  <span class="suffix"><slot name="suffix"></slot></span>
</div>
<div class="underline">
  <div class="unfocused-line" part="unfocused-line"></div>
  <div class="focused-line" part="focused-line"></div>
</div>
<div class="add-on-content" part="add-on">
  <slot name="add-on"></slot>
</div>
```

## Estilos internos

Las dos líneas, la fina en reposo y la gruesa que crece desde el centro con el foco:

<!-- css paper-input-container .unfocused-line -->

<!-- css paper-input-container .focused-line -->

El mensaje de error, que cerrado no ocupa:

<!-- css paper-input-error :host -->

## Personalización

Las cuatro variables de color valen para todos los campos de Paper, no solo para este.

```html demo
<style>
  .oscura {
    padding: 8px 16px;
    background: #263238;
    --paper-input-container-color: #b0bec5;
    --paper-input-container-focus-color: #80cbc4;
    --paper-input-container-input-color: #fff;
    --paper-input-container-invalid-color: #ff8a80;
  }

  .grande::part(input) {
    font-size: 24px;
    line-height: 32px;
  }
</style>

<div class="oscura">
  <paper-input label="Sobre fondo oscuro" value="Se lee bien"></paper-input>
</div>
<paper-input class="grande" label="Importe" value="1.250"></paper-input>
```

```js check
const [oscuro, grande] = stage.querySelectorAll('paper-input');
equal(getComputedStyle(oscuro.nativeInput).color, 'rgb(255, 255, 255)', 'la letra');
equal(getComputedStyle(grande.nativeInput).fontSize, '24px', 'el tamaño');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Vacío | Sin nada escrito | La etiqueta, en el sitio del texto | `value` vacío | El nombre del campo |
| Con foco | Pulsarlo o el tabulador | La línea y la etiqueta, del color principal | `focused`; `focused-changed` | El campo y lo que hay escrito |
| Escrito | Escribir, o asignar `value` | La etiqueta, arriba | `value`; `value-changed` e `input`; al salir, `change` | Cada letra |
| No válido | No cumple lo que se pide | En rojo, y el mensaje | `invalid`, `validity`; `invalid-changed` | `aria-invalid="true"`, y el mensaje al salir |
| Solo lectura | `readonly` | Nada | `readonly` | «Solo lectura» |
| Deshabilitado | `disabled`, o un `<fieldset disabled>` | Atenuado, con la línea a trazos | `disabled`; `disabled-changed` | No disponible |

## Accesibilidad

- **Papel.** Es un `<input>` o un `<textarea>` del navegador: se lee, se dicta y se rellena solo como cualquier otro.
- **Nombre.** Lo da `label`. Si el campo no lleva etiqueta a la vista, póngale `aria-label`.
- **Error.** El mensaje se anuncia al salir y queda ligado al campo, igual que el contador. Rojo sin mensaje no dice nada a quien no ve el color.
- **Teclado.** El del navegador. Intro envía el formulario; en `paper-textarea`, cambia de línea.
- **Foco.** `focus()` deja el cursor donde estaba, sin seleccionar lo escrito. Pulsar la etiqueta, el prefijo o el sufijo también lleva al campo.
- **Movimiento.** Si la persona pide menos movimiento, la etiqueta, la línea y el mensaje cambian sin animación.
- **Relleno automático.** `autocomplete` empieza en `off`. Si pide un dato personal, diga cuál: `name`, `email`, `current-password`.

## Encaja con

- `iron-form`: el formulario y cada campo enseñan su error. <!-- prueba: validate: el formulario y cada campo muestran su error; novalidate lo salta -->
- `paper-item`: al final de una fila cabe, queda centrado y no la selecciona. <!-- prueba: campo al final de una fila: cabe, va centrado y no la selecciona -->
- `paper-listbox`: en un `paper-textarea` dentro de una fila, las teclas son suyas. <!-- prueba: en un área de texto dentro de una fila las teclas son suyas -->
- `paper-tooltip`: se ve también en un prefijo o en un sufijo. <!-- prueba: un rótulo hermano se ve también en barra, sufijo, disparador, filas, pestañas y páginas -->
- `paper-stepper`: con `required`, no deja pasar de paso. <!-- prueba: paper-stepper linear: valida los campos de Paper del paso, y elegir en un menú no cambia de paso -->
- `paper-expansion-panel`: plegado, su valor se envía igual. <!-- prueba: los campos de un panel envían su valor, y su cabecera no envía el formulario -->
- `paper-table`: en las celdas, para editar la tabla. <!-- prueba: paper-table en un formulario: se envían los campos de sus celdas, no sus casillas de elegir -->
- `paper-dialog`: mide lo que el diálogo le deja. <!-- prueba: en un diálogo, el calendario, el riel, los destinos, el mazo y el contenedor de campo no se aplastan ni se salen -->
- `iron-filter`: filtra una lista con lo que se escribe. <!-- prueba: filas: query-from sigue lo que se escribe, con debounce -->

## Dependencias

- `iron-autogrow-textarea`: el `<textarea>` que crece, en `paper-textarea`.
- `iron-behaviors`: ser un campo de formulario, enviar con Intro y los rótulos.
- `iron-input`: `allowed-pattern` y saber lo que hay escrito.
- `iron-validatable-behavior`: `validator` y `validate()`.
- `paper-styles`: la letra.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-input` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El mensaje de error se pintaba encima de lo que hubiera debajo | Abre su sitio, y lo devuelve al irse |
| Para enviarlo en un `<form>` hacía falta `iron-form` | Se envía, se valida y se reinicia solo |
| Intro no enviaba el formulario | Lo envía |
| El contador no se enteraba si cambiaba `maxlength` | Sigue al que haya |
| Con un `paper-icon-button` dentro medía 16 px más que los demás campos | Mide lo mismo |
| `validator` era el nombre de un `iron-validator` | También una función |
| Los mixins `--paper-input-container-label`, `-underline`, `-input`… | CSS normal y las partes de la API |
| Solo subrayado | También `outlined` |

## Limitaciones

- `list` no encuentra un `<datalist>` de la página: el `<input>` está en otro árbol. Para sugerir, `paper-autocomplete`.
- `paper-textarea` no tiene `prefix` ni `suffix`.
- Con `type="file"`, `value` es el nombre que da el navegador. Los archivos están en `nativeInput.files`.
- `type="date"` y `type="time"` abren el calendario del navegador. El de Paper es `paper-date-picker`.

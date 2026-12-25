Un botón de Material Design, plano o elevado, con una onda que nace donde se pulsa. Puede quedarse activo, enviar un formulario y llevar dentro un icono o cualquier otra cosa.

## Demostración

```html playground raised toggles active disabled noink texto --paper-button-ink-color
<paper-button raised>Guardar</paper-button>
```

## Cuándo usarlo

Para lo que ocurre en la página al pulsarlo: guardar, enviar, abrir, cancelar. Elevado, destaca la acción principal. Plano, acompaña en diálogos, tarjetas y barras.

| Si hace falta | Es mejor |
| --- | --- |
| Solo un icono | `paper-icon-button` |
| La acción principal de la pantalla, siempre a la vista | `paper-fab` |
| Encender o apagar un ajuste | `paper-toggle-button` |
| Elegir entre unas pocas opciones | `paper-segmented-button` o `paper-radio-group` |
| Varias acciones en un menú | `paper-menu`, abierto por un `paper-button` |
| Ir a otra página | Un enlace, o `paper-item` con `href` en una lista |

## Uso básico

```html demo
<paper-button raised>Guardar</paper-button>

<script type="module">
  import '@peipers/paper-button';
</script>
```

```js check
const boton = stage.querySelector('paper-button');
equal(boton.elevation, 1, 'elevado, en reposo');
equal(boton.getAttribute('role'), 'button', 'es un botón');
```

## Ejemplos

### Plano, elevado y deshabilitado

```html demo
<paper-button>Plano</paper-button>
<paper-button raised>Elevado</paper-button>
<paper-button disabled>Plano</paper-button>
<paper-button raised disabled>Elevado</paper-button>
```

```js check
equal([...stage.querySelectorAll('paper-button')].map((one) => one.elevation).join(), '0,1,0,0', 'solo el elevado que se puede pulsar tiene sombra');
```

### Con un icono

Lo de dentro va en fila y centrado: `gap` lo separa.

```html demo
<paper-button raised style="gap: 8px">
  <iron-icon icon="save"></iron-icon>
  Guardar
</paper-button>
```

```js check
const icono = stage.querySelector('iron-icon').getBoundingClientRect();
const boton = stage.querySelector('paper-button').getBoundingClientRect();
equal(Math.abs(icono.top + icono.height / 2 - boton.top - boton.height / 2) < 1, true, 'el icono, centrado');
```

### Que se queda activo

Con `toggles`, cada pulsación cambia `active`. `change` avisa cuando lo cambia una persona.

```html demo
<paper-button id="seguir" toggles raised>Seguir</paper-button>

<script type="module">
  const boton = document.getElementById('seguir');
  boton.addEventListener('change', () => {
    boton.textContent = boton.active ? 'Siguiendo' : 'Seguir';
  });
</script>
```

```js check
const boton = stage.querySelector('paper-button');
boton.click();
equal(boton.textContent, 'Siguiendo', 'al activarlo');
await settle(boton);
equal(boton.getAttribute('aria-pressed'), 'true', 'lo anuncia');
boton.click();
equal(boton.textContent, 'Seguir', 'al quitarlo');
```

### En un formulario

Con `type`, envía o vacía el formulario que lo contiene. Si está fuera, `form="alta"` le dice cuál. Los campos se validan antes de enviar.

```html demo
<form id="alta">
  <paper-input name="nombre" label="Nombre" required></paper-input>
  <paper-button type="submit" raised>Enviar</paper-button>
  <paper-button type="reset">Vaciar</paper-button>
</form>
<paper-toast id="enviado"></paper-toast>

<script type="module">
  const form = document.getElementById('alta');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const datos = new FormData(form);
    document.getElementById('enviado').show(`Enviado: ${datos.get('nombre')}`);
  });
</script>
```

```js check
const [enviar, vaciar] = stage.querySelectorAll('paper-button');
const campo = stage.querySelector('paper-input');
const aviso = stage.querySelector('paper-toast');
enviar.click();
await until(() => campo.invalid, 'sin nombre no se envía');
equal(aviso.opened, false, 'y no hay aviso');
campo.value = 'Ana';
await settle(campo);
enviar.click();
await until(() => aviso.opened, 'el aviso');
equal(aviso.text, 'Enviado: Ana', 'lo enviado');
aviso.close();
vaciar.click();
await until(() => campo.value === '', 'vacío otra vez');
```

### En un diálogo

Abre el diálogo y lo cierra, sin script: el diálogo tiene el `id` del botón en `for`, y los de dentro, `dialog-confirm` y `dialog-dismiss`.

```html demo
<paper-button id="borrar" raised>Borrar la nota</paper-button>

<paper-dialog for="borrar" modal>
  <h2>¿Borrar la nota?</h2>
  <p>No se puede deshacer.</p>
  <div class="buttons">
    <paper-button dialog-dismiss>Cancelar</paper-button>
    <paper-button dialog-confirm autofocus>Borrar</paper-button>
  </div>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
stage.querySelector('#borrar').click();
await until(() => dialogo.opened, 'abierto');
dialogo.querySelector('[dialog-confirm]').click();
await until(() => !dialogo.opened, 'cerrado');
equal(dialogo.closingReason.confirmed, true, 'confirmado');
```

## Anatomía

Pulsado, para que se vea la onda.

```html anatomy x3
<paper-button raised>Guardar</paper-button>
```

```js anatomy
const boton = document.querySelector('paper-button');
const { left, top, width, height } = boton.getBoundingClientRect();
boton.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, clientX: left + width * 0.7, clientY: top + height / 2 }));
for (const onda of boton.shadowRoot.querySelector('paper-ripple').shadowRoot.getAnimations()) {
  onda.pause();
  onda.currentTime = 90;
}
```

1. **Superficie** (`:host`, izquierda): el propio elemento. Sin fondo si no se le pone uno, y con las esquinas de 3 px.
2. **Contenido** (`slot`, arriba): lo que se ponga dentro, en fila y centrado. El texto sale en mayúsculas.
3. **Onda** (`.wave`, derecha): un `paper-ripple` que tapa el botón. Nace donde se pulsa, crece mientras se mantiene y se desvanece al soltar.
4. **Sombra** (`:host`, abajo): solo con `raised`. Pulsado o activo es mayor.

## Estructura interna

```html structure
<slot></slot>
<!-- desde la primera vez que se pulsa -->
<paper-ripple aria-hidden="true"></paper-ripple>
```

La onda no está hasta que hace falta: un botón que nadie ha pulsado solo tiene el `<slot>`, y así una página con cientos de botones no lleva cientos de ondas. Con `noink` no se crea nunca.

El `<slot>` no tiene nombre: recibe todo lo que se escriba dentro del elemento.

## Estilos internos

Se dibuja en su propio elemento, sin ninguna caja dentro. Por eso lo que se le ponga desde fuera (`background`, `color`, `padding`…) vale directamente. Va en línea con el texto, y lo de dentro se reparte con flexbox:

<!-- css :host { display, vertical-align, align-items, justify-content, min-width, margin, padding, border-radius } -->

Las medidas van en `em`: crecen con la letra. El tamaño y el grosor los toma de la página, y la familia es Roboto:

<!-- css :host { font, font-family, text-transform } -->

La sombra sale del atributo `elevation`, que el botón se pone solo: 1 en reposo, 3 con el foco del teclado y 4 pulsado o activo. Las tres son variables, y al cambiar de una a otra hay una transición:

<!-- css :host([elevation='1']) -->

<!-- css :host { transition } -->

Deshabilitado pierde el fondo y el color, y deja pasar el ratón:

<!-- css :host([disabled]) -->

## Personalización

Es un elemento más de la página: se le da estilo desde fuera, con CSS normal. La onda toma el color del texto, o el de `--paper-button-ink-color`.

```html demo
<style>
  .principal:not([disabled]) {
    background: #3f51b5;
    color: #fff;
  }
  .discreto {
    --paper-button-ink-color: #ff4081;
    text-transform: none;
  }
</style>

<paper-button raised class="principal">Guardar</paper-button>
<paper-button raised class="principal" disabled>Guardar</paper-button>
<paper-button class="discreto">Más tarde</paper-button>
```

```js check
const [uno, dos, tres] = stage.querySelectorAll('paper-button');
equal(getComputedStyle(uno).backgroundColor, 'rgb(63, 81, 181)', 'con su color');
equal(getComputedStyle(dos).backgroundColor, 'rgb(234, 234, 234)', 'deshabilitado, el de siempre');
equal(getComputedStyle(tres).textTransform, 'none', 'sin mayúsculas');
```

> Lo que se pone desde fuera gana a lo de dentro. Si le da un fondo, déjelo para cuando se puede pulsar, con `:not([disabled])`, o el botón deshabilitado parecerá uno más.

Los estados también se eligen desde fuera, con sus atributos:

```css
paper-button[active] { background: #ffe082; }
paper-button:focus-visible { outline: 2px solid #3f51b5; outline-offset: 2px; }
```

No tiene partes (`::part`): no hay nada dentro que haga falta tocar.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | La sombra 1, si es elevado | `elevation` | Botón |
| Con el foco del teclado | El tabulador | La letra en negrita; plano, un velo del 12 % del color de la letra; elevado, la sombra 3 | `focused`; `focused-changed` | Botón |
| Pulsado | El puntero o Espacio, mientras dura | La onda; elevado, la sombra 4 | `pressed`; `ripple-end` al desvanecerse la onda | Nada nuevo |
| Activo | Cada pulsación, con `toggles` | Elevado, la sombra 4; plano, el mismo velo | `active`; `active-changed` y `change` | `aria-pressed="true"` |
| Deshabilitado | `disabled` | Gris `#a8a8a8`; elevado, con fondo `#eaeaea` y sin sombra | `disabled`; `disabled-changed` | `aria-disabled="true"` |

Al pasar el ratón por encima solo cambia el puntero. El velo va por encima del fondo que le ponga la página y por debajo de la letra.

## Accesibilidad

Es un botón para el lector de pantalla y para el teclado: se pone `role="button"` y `tabindex="0"`, salvo que ya traiga otros. Su nombre es el texto que lleva dentro; si solo lleva un icono, hace falta `aria-label`.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al botón, si no está deshabilitado |
| Intro | Lo pulsa al bajar la tecla |
| Espacio | Lo pulsa al soltarla; mientras, queda pulsado |

Con Mayúsculas funcionan igual. Con Control, Alt o Comando no hacen nada, y las que van a un campo o a un enlace de dentro son de ellos.

- **Activo.** Con `toggles`, `aria-pressed` dice si lo está. Si abre algo, `aria-active-attribute="aria-expanded"` lo cambia por ese atributo.
- **Deshabilitado.** Sale del orden del tabulador, pierde el foco y pone `aria-disabled`. Al habilitarlo recupera el `tabindex` que tenía.
- **Foco.** Solo se marca el del teclado: con la letra en negrita, como en el original, y además un velo si es plano o más sombra si es elevado. No hay contorno; si hace falta, añádalo con `:focus-visible`.
- **Movimiento.** Si la persona pide menos movimiento, la onda no crece: tiñe el botón y se desvanece.
- **Contraste.** El color del texto es el de la página. Con los colores forzados del sistema, el elevado lleva un borde en lugar de sombra, y el activo se marca con el color de la selección.

## Encaja con

- `paper-item`: al final de una fila cabe, queda centrado y no la selecciona. <!-- prueba: botón al final de una fila: cabe, va centrado y no la selecciona -->
- `paper-menu`: abre el menú de una fila sin elegirla. <!-- prueba: paper-menu en una fila: el botón abre el menú sin elegir la fila; elegir una acción la cierra -->
- `iron-collapse`: pliega y despliega desde una fila. <!-- prueba: un botón al final de una fila pliega y despliega sin seleccionarla -->
- `paper-dialog`: mide lo mismo dentro que fuera, también como hijo directo. <!-- prueba: controles de tamaño propio como hijos directos de un diálogo: miden lo mismo que fuera y entran con la sangría -->
- `paper-side-sheet`: la abre desde un diálogo sin cerrarlo. <!-- prueba: paper-side-sheet en un diálogo: abrirla modal y cerrarla con Escape no cierra el diálogo -->
- `paper-card`: en la fila de acciones, separado por un `paper-divider` vertical. <!-- prueba: paper-divider: entre las opciones de un menú no es una opción; en una tarjeta ocupa el ancho -->
- `paper-checkbox`, `paper-toggle-button` y `paper-radio-button`: en la misma línea de texto, a la misma altura. <!-- prueba: en una línea, casillas, opciones, interruptores, botones y esperas van centrados -->
- `paper-tooltip`: dentro del botón se ve y no le cambia el tamaño. <!-- prueba: un rótulo puesto dentro de cualquier pieza se ve y no cambia su tamaño -->
- `iron-paginate`: hace de «siguiente» y se deshabilita al llegar al final. <!-- prueba: iron-paginate dentro de una lista no es una fila; los botones de Paper se desactivan -->

## Dependencias

- `iron-behaviors`: todo lo de un botón que no es su aspecto: pulsarlo, el teclado, el foco, `active`, `disabled` y cuál es su formulario.
- `paper-ripple`: la onda.
- `paper-styles`: las sombras y los ajustes para los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-button` 3.0.1. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Los mixins `--paper-button`, `--paper-button-disabled`, `--paper-button-flat-keyboard-focus` y `--paper-button-raised-keyboard-focus` | CSS normal sobre `paper-button`, `paper-button[disabled]` y `paper-button:focus-visible` |
| La clase `keyboard-focus` | `:focus-visible` |
| `ensureRipple()`, `getRipple()` y `hasRipple()` | La onda es cosa suya: solo se elige su color, o que no la haya con `noink` |
| `pointerDown` y `receivedFocusFromKeyboard` | `pressed` y `:focus-visible` |
| La onda se crea al recibir el foco | Se crea al pulsar |
| Intro y Espacio hacen clic un instante después | Hacen clic en el momento |
| Uno plano activo se veía igual que en reposo, y con el foco solo cambiaba a negrita | Lleva además un velo |
| Para enviar un formulario hacía falta un script | `type="submit"`, `type="reset"` y `form` |

## Limitaciones

- No tiene `href`. Como en Polymer, se puede envolver en un enlace (`<a href="…" tabindex="-1">`), y lo abren el clic, Intro y Espacio. Aun así, quien use un lector de pantalla oirá «botón» y no «enlace»: para navegar es mejor un enlace.
- Al enviar un formulario, `event.submitter` es un botón nativo que solo existe mientras dura el evento. Lleva el `name` y el `value` de este, pero no es este.
- Un fondo puesto desde la página sobre `paper-button` se queda también al deshabilitarlo: el estilo de la página manda. Póngalo en `paper-button:not([disabled])`.
- No marca nada al pasar el ratón por encima, como el original.

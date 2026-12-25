Un interruptor: enciende o apaga algo al momento. Se pulsa, se arrastra o se cambia con el teclado.

## Demostración

```html playground checked disabled invalid noink texto --paper-toggle-button-checked-bar-color --paper-toggle-button-checked-button-color --paper-toggle-button-unchecked-bar-color --paper-toggle-button-unchecked-button-color --paper-toggle-button-label-color --paper-toggle-button-label-spacing
<paper-toggle-button checked>Wifi</paper-toggle-button>
```

## Cuándo usarlo

Para algo que cambia en cuanto se toca: el wifi, los avisos, el modo oscuro. Si hay que darle después a «Guardar», es mejor una casilla.

| Si hace falta | Es mejor |
| --- | --- |
| Aceptar algo en un formulario | `paper-checkbox` |
| Elegir entre dos cosas con nombre | `paper-radio-group` o `paper-segmented-button` |
| Un icono que se queda activo | `paper-icon-button` con `toggles` |

## Uso básico

```html demo
<paper-toggle-button>Recibir avisos</paper-toggle-button>

<script type="module">
  import '@peipers/paper-toggle-button';
</script>
```

```js check
const interruptor = stage.querySelector('paper-toggle-button');
interruptor.click();
equal(interruptor.checked, true, 'encendido');
await settle(interruptor);
equal(interruptor.getAttribute('aria-pressed'), 'true', 'lo que se anuncia');
interruptor.click();
```

## Ejemplos

### Estados

```html demo
<div style="display: grid; justify-items: start; gap: 12px">
  <paper-toggle-button>Apagado</paper-toggle-button>
  <paper-toggle-button checked>Encendido</paper-toggle-button>
  <paper-toggle-button disabled>Deshabilitado</paper-toggle-button>
  <paper-toggle-button checked disabled>Encendido y deshabilitado</paper-toggle-button>
</div>
```

```js check
const todos = [...stage.querySelectorAll('paper-toggle-button')];
equal(todos.map((one) => one.checked).join(), 'false,true,false,true', 'cada uno');
```

### Cambiar algo al momento

```html demo
<paper-toggle-button id="detalles">Ver los detalles</paper-toggle-button>
<p id="texto" hidden>Pedido del jueves, tres artículos.</p>

<script type="module">
  const detalles = document.getElementById('detalles');
  detalles.addEventListener('change', () => {
    document.getElementById('texto').hidden = !detalles.checked;
  });
</script>
```

```js check
stage.querySelector('paper-toggle-button').click();
equal(stage.querySelector('#texto').hidden, false, 'se ven');
```

### En una lista de ajustes

En `slot="item-action"` va al final de la fila, y arrastrarlo no la mueve. Sin etiqueta necesita `aria-label`.

```html demo
<paper-listbox aria-label="Ajustes" style="width: 280px">
  <paper-item>Wifi
    <paper-toggle-button slot="item-action" checked
      aria-label="Wifi"></paper-toggle-button>
  </paper-item>
  <paper-item>Bluetooth
    <paper-toggle-button slot="item-action" aria-label="Bluetooth"></paper-toggle-button>
  </paper-item>
</paper-listbox>
```

```js check
const lista = stage.querySelector('paper-listbox');
stage.querySelector('[aria-label=Bluetooth]').click();
equal(lista.selected ?? 'nada', 'nada', 'la fila no se elige');
```

## Anatomía

```html anatomy x4
<paper-toggle-button checked>Wifi</paper-toggle-button>
```

1. **Pista** (`#toggleBar`, izquierda): de 36 × 14 px, a media opacidad.
2. **Botón** (`#toggleButton`, arriba): un círculo de 20 px que recorre 16.
3. **Etiqueta** (`#toggleLabel`, derecha): el contenido, a 8 px. Sin contenido no ocupa.

La onda, al pulsar, mide 48 px y va con el botón.

## Estructura interna

```html structure
<div class="toggle-container">
  <div id="toggleBar" class="toggle-bar" part="bar"></div>
  <div id="toggleButton" class="toggle-button" part="button">
    <!-- desde la primera vez que hace falta -->
    <paper-ripple id="ink" class="toggle-ink" part="ink"
      aria-hidden="true"></paper-ripple>
  </div>
</div>
<div id="toggleLabel" class="toggle-label" part="label"><slot></slot></div>
```

## Estilos internos

La pista y el botón:

<!-- css .toggle-bar -->

<!-- css .toggle-button -->

Encendido, el botón se mueve a la derecha y los dos toman el color del tema:

<!-- css :host([checked]) .toggle-button -->

<!-- css :host([checked]:not(:disabled)) .toggle-bar -->

## Personalización

Los colores tienen variables para apagado, encendido y no válido. El resto, desde sus partes.

```html demo
<style>
  .hierba {
    --paper-toggle-button-checked-bar-color: #1b5e20;
    --paper-toggle-button-checked-button-color: #1b5e20;
    --paper-toggle-button-checked-ink-color: #1b5e20;
  }
  .recto::part(bar),
  .recto::part(button) { border-radius: 2px; }
</style>

<paper-toggle-button class="hierba" checked>Otro color</paper-toggle-button>
<paper-toggle-button class="recto" checked>Otra forma</paper-toggle-button>
```

```js check
const boton = (clase) => getComputedStyle(stage.querySelector(clase).shadowRoot.getElementById('toggleButton'));
equal(boton('.hierba').backgroundColor, 'rgb(27, 94, 32)', 'su color');
equal(boton('.recto').borderTopLeftRadius, '2px', 'su forma');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Apagado | Nada | El botón a la izquierda | `checked` es `false` | `aria-pressed="false"` |
| Encendido | Pulsarlo o arrastrarlo | El botón a la derecha, de color | `checked`; `change`, `iron-change` y `checked-changed` | `aria-pressed="true"` |
| Con el foco del teclado | El tabulador | La onda se queda puesta | `focused`; `focused-changed` | Botón, con su etiqueta |
| No válido | `required` apagado, al enviar | La pista y el botón en rojo | `invalid`; `invalid-changed` | `aria-invalid="true"` |
| Deshabilitado | `disabled`, suyo o de un `<fieldset>` | En gris | `disabled`; `disabled-changed` | `aria-disabled="true"` |

Al arrastrarlo, `change` llega cada vez que el botón cruza la mitad.

## Accesibilidad

Es un botón con `aria-pressed`, como en Polymer. Su nombre es la etiqueta; no la cambie al encenderlo, porque el estado ya se anuncia.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al interruptor, si no está deshabilitado |
| Espacio | Lo cambia al soltarla |
| Intro | Lo cambia |

- **Foco.** Lo marca la onda, también con `noink`. Con los colores forzados del sistema, un contorno.
- **Movimiento.** Si la persona pide menos movimiento, el botón salta de un lado al otro.
- **Arrastre.** Nunca hace falta: un clic hace lo mismo.

## Encaja con

- `paper-item`: al final de una fila cabe, queda centrado y no la selecciona. <!-- prueba: interruptor al final de una fila: cabe, va centrado y no la selecciona -->
- `paper-item` con `dismissible`: arrastrar el interruptor no se lleva la fila. <!-- prueba: arrastrar un deslizador o un interruptor no desliza la fila que lo contiene -->
- `paper-tooltip`: puesto dentro, no se toma por su etiqueta. <!-- prueba: el interruptor no toma un rótulo por etiqueta -->
- `iron-form`: vuelve a lo que tenía al llamar a `saveResetValues()`. <!-- prueba: paper-toggle-button: con saveResetValues() de iron-form vuelve a lo que tenía entonces, entero -->

## Dependencias

- `iron-behaviors`: distingue la etiqueta de un rótulo o una insignia puestos dentro.
- `paper-behaviors`: encenderlo, el teclado, la onda, el formulario y la validación.
- `paper-ripple`: la onda, que aquí nace donde se pulsa.
- `paper-styles`: la letra y el contorno del foco con los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-toggle-button` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Ocupaba la fila entera, y toda ella lo cambiaba | Ocupa lo suyo y va en línea, como la casilla |
| Sin etiqueta reservaba su separación | No la reserva |
| Los mixins `--paper-toggle-button-checked-bar`, `-button`, `-ink` y los de sin marcar | Las partes `bar`, `button` e `ink`, con `paper-toggle-button[checked]::part(bar)` |
| Para enviarlo hacía falta `iron-form` | Va en cualquier `<form>` |

## Limitaciones

- Se anuncia como un botón pulsado o sin pulsar, no como un interruptor (`role="switch"`).
- La etiqueta va siempre después. Para ponerla antes, use un `paper-item` con el interruptor en `slot="item-action"`.

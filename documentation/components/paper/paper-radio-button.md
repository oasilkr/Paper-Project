Un círculo con su etiqueta, para elegir una opción entre varias. Lo normal es ponerlo dentro de un `paper-radio-group`, que es quien deja solo uno marcado.

## Demostración

```html playground checked disabled invalid noink texto --paper-radio-button-checked-color --paper-radio-button-unchecked-color --paper-radio-button-label-color --paper-radio-button-error-color --paper-radio-button-size --paper-radio-button-label-spacing
<paper-radio-button checked>Mensual</paper-radio-button>
```

## Cuándo usarlo

Dentro de un `paper-radio-group`, para elegir uno entre dos y cinco. Suelto casi nunca hace falta: para un sí o no es más clara una casilla.

| Si hace falta | Es mejor |
| --- | --- |
| Un sí o no | `paper-checkbox` |
| Elegir entre muchas opciones | `paper-dropdown-menu` |
| Opciones cortas, en una fila de botones | `paper-segmented-button` |

## Uso básico

En un grupo, `name` es lo que distingue a cada opción.

```html demo
<paper-radio-group selected="mes" aria-label="Pago">
  <paper-radio-button name="mes">Mensual</paper-radio-button>
  <paper-radio-button name="anio">Anual</paper-radio-button>
</paper-radio-group>

<script type="module">
  import '@peipers/paper-radio-button';
  import '@peipers/paper-radio-group';
</script>
```

```js check
const [mes, anio] = stage.querySelectorAll('paper-radio-button');
anio.click();
equal(`${mes.checked} ${anio.checked}`, 'false true', 'solo uno');
```

## Ejemplos

### Estados

```html demo
<div style="display: grid; justify-items: start; gap: 12px">
  <paper-radio-button>Sin marcar</paper-radio-button>
  <paper-radio-button checked>Marcado</paper-radio-button>
  <paper-radio-button disabled>Deshabilitado</paper-radio-button>
  <paper-radio-button checked disabled>Marcado y deshabilitado</paper-radio-button>
</div>
```

```js check
const botones = [...stage.querySelectorAll('paper-radio-button')];
equal(botones.map((one) => one.getAttribute('aria-checked')).join(), 'false,true,false,true', 'cada uno');
```

### Suelto

Sin grupo, un clic lo marca y otro lo desmarca.

```html demo
<paper-radio-button name="copia" value="si">Enviarme una copia</paper-radio-button>
```

```js check
const boton = stage.querySelector('paper-radio-button');
boton.click();
equal(boton.checked, true, 'un clic lo marca');
boton.click();
equal(boton.checked, false, 'y otro lo desmarca');
```

## Anatomía

```html anatomy x4
<paper-radio-button checked>Anual</paper-radio-button>
```

1. **Borde** (`#offRadio`, izquierda): un círculo de 16 px, con un borde de 2.
2. **Punto** (`#onRadio`, arriba): crece desde el centro al marcarlo.
3. **Etiqueta** (`#radioLabel`, derecha): el contenido, a 10 px.

La onda, al pulsar, es un círculo de 48 px con el mismo centro.

## Estructura interna

```html structure
<div id="radioContainer" part="radio">
  <div id="offRadio"></div>
  <div id="onRadio"></div>
  <!-- desde la primera vez que hace falta -->
  <paper-ripple class="circle" id="ink" aria-hidden="true"></paper-ripple>
</div>
<div id="radioLabel" part="label"><slot></slot></div>
```

## Estilos internos

El borde y el punto son dos círculos, uno encima del otro:

<!-- css #offRadio -->

<!-- css #onRadio -->

Cuando no vale:

<!-- css :host([invalid]:not([checked])) #offRadio -->

Al marcarlo, el punto crece hasta la mitad:

<!-- css :host([checked]) #onRadio -->

## Personalización

```html demo
<style>
  .teja {
    --paper-radio-button-checked-color: #bf360c;
    --paper-radio-button-checked-ink-color: #bf360c;
  }
  .mayor { --paper-radio-button-size: 24px; }
</style>

<paper-radio-button class="teja" checked>Otro color</paper-radio-button>
<paper-radio-button class="mayor" checked>Más grande</paper-radio-button>
```

```js check
const dentro = (clase, id) => stage.querySelector(clase).shadowRoot.getElementById(id);
equal(getComputedStyle(dentro('.teja', 'onRadio')).backgroundColor, 'rgb(191, 54, 12)', 'su color');
equal(dentro('.mayor', 'radioContainer').offsetWidth, 24, 'su tamaño');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Sin marcar | Nada | Un borde | `checked` es `false` | `aria-checked="false"` |
| Marcado | Pulsarlo, o elegirlo en su grupo | El borde de color y el punto | `checked`; `change`, `iron-change` y `checked-changed` | `aria-checked="true"` |
| Con el foco del teclado | El tabulador, o las flechas en un grupo | La onda se queda puesta | `focused`; `focused-changed` | Botón de opción, con su etiqueta |
| No válido | `required` sin marcar, al enviar | El borde en rojo | `invalid`; `invalid-changed` | `aria-invalid="true"` |
| Deshabilitado | `disabled`, suyo o de un `<fieldset>` | Más tenue y en gris | `disabled`; `disabled-changed` | `aria-disabled="true"` |

## Accesibilidad

`role="radio"`, y su nombre es la etiqueta. En un grupo solo uno recibe el tabulador; las flechas van a los demás.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al botón, si no está deshabilitado |
| Espacio | Lo marca al soltarla |
| Intro | Lo marca |

- **Foco.** Lo marca la onda, también con `noink`. Con los colores forzados del sistema, un contorno.
- **Movimiento.** Si la persona pide menos movimiento, el punto aparece de golpe.

## Encaja con

- `paper-radio-group`: es quien elige uno y desmarca el anterior. <!-- prueba: un clic elige y desmarca el anterior, con un aviso -->
- `paper-item`: al final de una fila cabe, queda centrado y no la selecciona. <!-- prueba: opción al final de una fila: cabe, va centrado y no la selecciona -->
- `iron-form`: vuelve a lo que tenía al llamar a `saveResetValues()`. <!-- prueba: paper-radio-button: con saveResetValues() de iron-form vuelve a lo que tenía entonces, entero -->

## Dependencias

- `paper-behaviors`: marcarlo, el teclado, la onda, el formulario y la validación.
- `paper-styles`: la letra y el contorno del foco con los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-radio-button` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Para enviarlo hacía falta `iron-form` | Va en cualquier `<form>` |
| Cuando no valía se veía igual | El borde en rojo, como en `paper-checkbox` |
| El mixin `--paper-radio-button-radio-container` | La parte `radio` |
| Los mixins `--paper-radio-button-label` y `--paper-radio-button-label-checked` | La parte `label` |

## Limitaciones

- Dos sueltos con el mismo `name` no se excluyen, al contrario que los del navegador: eso lo hace el grupo.

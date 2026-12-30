Un selector para elegir cualquier color: con un área y una franja de tono, o con una rueda. Va a la vista, en la página o en un diálogo.

## Demostración

```html playground alpha color-wheel no-hex disabled --paper-color-picker-area-height --paper-color-picker-width
<paper-color-picker value="#3f51b5"></paper-color-picker>
```

## Cuándo usarlo

Cuando la persona necesita un color concreto, que no está en ninguna lista: el de una marca, el de un tema.

| Si hace falta | Es mejor |
| --- | --- |
| Elegir entre colores ya hechos, o un botón que abra el selector | `paper-swatch-picker` |
| Escribir un código que ya se tiene | `paper-input` |

## Uso básico

```html demo
<paper-color-picker value="#009688" aria-label="Color del grupo">
</paper-color-picker>

<script type="module">
  import '@peipers/paper-color-picker';
</script>
```

```js check
const selector = stage.querySelector('paper-color-picker');
await settle(selector);
equal(selector.value, '#009688', 'el color');
selector.focus();
key(selector.shadowRoot.activeElement, 'keydown', 'ArrowDown');
equal(selector.value !== '#009688', true, 'una flecha lo oscurece');
```

## Ejemplos

### Con transparencia

`alpha` añade su franja. Si el color no es opaco, el valor lleva dos cifras más: `#rrggbbaa`.

```html demo
<paper-color-picker alpha value="#e91e63cc" aria-label="Color del velo">
</paper-color-picker>
```

```js check
const selector = stage.querySelector('paper-color-picker');
await settle(selector);
const franja = selector.shadowRoot.querySelector('#alpha');
equal(franja.value, 80, 'al 80 %');
key(franja, 'keydown', 'End');
equal(selector.value, '#e91e63', 'opaco, con seis cifras');
```

### Con rueda y canales

`color-wheel` cambia el área por una rueda de tono y saturación, y las franjas por un canal con su número para cada cosa.

```html demo
<paper-color-picker color-wheel value="#ff7043" aria-label="Color del texto">
</paper-color-picker>
```

```js check
const selector = stage.querySelector('paper-color-picker');
await settle(selector);
const canales = [...selector.shadowRoot.querySelectorAll('[part=channel]')];
equal(canales.map((uno) => uno.value).join(' '), '255 112 67 100', 'rojo, verde, azul y brillo');
```

### Con una paleta

Un `paper-swatch-picker` dentro es su paleta: al elegir en ella cambia el color, y ella marca el del selector.

```html demo
<paper-color-picker value="#ff5722" aria-label="Color de la etiqueta">
  <paper-swatch-picker inline no-values no-palettes views="grid"
    color-list="#f44336 #ff5722 #ffc107 #4caf50 #2196f3 #673ab7">
  </paper-swatch-picker>
</paper-color-picker>

<script type="module">
  import '@peipers/paper-swatch-picker';
</script>
```

```js check
const selector = stage.querySelector('paper-color-picker');
const paleta = stage.querySelector('paper-swatch-picker');
await settle(selector);
await settle(paleta);
paleta.shadowRoot.querySelector('[data-color="#4caf50"]').click();
await settle(selector);
equal(selector.value, '#4caf50', 'el de la paleta');
selector.value = '#2196f3';
await settle(selector);
await settle(paleta);
const marcada = paleta.shadowRoot.querySelector('[aria-selected=true]');
equal(marcada.dataset.color, '#2196f3', 'y al revés');
```

### Ver el color mientras se elige

`value-changed` avisa a cada paso. `change`, solo al soltar, y si el color es otro.

```html demo
<paper-color-picker id="fondo" value="#ffe082" no-hex aria-label="Color de la nota">
</paper-color-picker>
<paper-card id="nota"
  style="color-scheme: light; color: #212121; --paper-card-background-color: #ffe082">
  <div class="card-content">Comprar café</div>
</paper-card>

<script type="module">
  const nota = document.getElementById('nota');
  document.getElementById('fondo').addEventListener('value-changed', (event) => {
    nota.style.setProperty('--paper-card-background-color', event.detail.value);
  });
</script>
```

```js check
const selector = stage.querySelector('paper-color-picker');
const nota = stage.querySelector('paper-card');
await settle(selector);
key(selector.shadowRoot.querySelector('#area'), 'keydown', 'ArrowLeft', { shiftKey: true });
const puesto = nota.style.getPropertyValue('--paper-card-background-color');
equal(puesto, selector.value, 'la nota lo sigue');
equal(puesto !== '#ffe082', true, 'y es otro');
```

### En un formulario

```html demo
<form>
  <paper-color-picker name="color" value="rebeccapurple" aria-label="Color">
  </paper-color-picker>
  <paper-button type="reset">Restablecer</paper-button>
</form>
```

```js check
const formulario = stage.querySelector('form');
const selector = stage.querySelector('paper-color-picker');
await settle(selector);
const enviado = () => new FormData(formulario).get('color');
equal(enviado(), '#663399', 'siempre en hexadecimal');
selector.value = '#000000';
formulario.reset();
equal(enviado(), '#663399', 'vuelve al inicial');
```

## Anatomía

```html anatomy
<paper-color-picker alpha value="#3f51b5cc" aria-label="Color"
  style="width: 230px"></paper-color-picker>
```

1. **Área** (`#area`, izquierda): la saturación, de izquierda a derecha, y el brillo, de abajo arriba.
2. **Punto** (`#thumb`, arriba): el color elegido.
3. **Tono** (`#hue`, derecha): un `paper-slider` de 0 a 360 grados.
4. **Opacidad** (`#alpha`, izquierda): con `alpha`.
5. **Muestra** (`#preview`, abajo): el color, sobre cuadros si no es opaco.
6. **Hexadecimal** (`#hexfield`, derecha): un `paper-input`. Admite `#rgb`, `#rrggbb` y, con `alpha`, `#rrggbbaa`.

## Estructura interna

```html structure
<div>
  <!-- sin color-wheel -->
  <div id="area" part="area" role="slider" aria-label="…" aria-valuetext="…">
    <div id="thumb" part="thumb"></div>
  </div>
  <!-- sin color-wheel -->
  <paper-slider id="hue" class="strip" part="hue" aria-label="…"></paper-slider>
  <!-- con alpha, sin color-wheel -->
  <paper-slider id="alpha" class="strip" part="alpha" aria-label="…"></paper-slider>
  <!-- con color-wheel -->
  <div id="wheel" part="wheel" role="slider" aria-label="…" aria-valuetext="…"></div>
  <!-- con color-wheel, uno por canal -->
  <div class="channel">
    <span aria-hidden="true"></span>
    <paper-slider part="channel" editable aria-label="…"></paper-slider>
  </div>
  <!-- sin no-hex -->
  <div class="row">
    <div id="preview" part="preview"></div>
    <paper-input id="hexfield" part="hex" label="…" maxlength="9"></paper-input>
  </div>
</div>
<div><slot></slot></div>
```

## Estilos internos

<!-- css #area -->

## Personalización

Mide 280 px de ancho, y menos si no cabe. El alto del área es también el de la rueda.

```html demo
<style>
  .grande {
    --paper-color-picker-width: 340px;
    --paper-color-picker-area-height: 200px;
  }
</style>

<paper-color-picker class="grande" value="#00bcd4" aria-label="Color del borde">
</paper-color-picker>
```

```js check
const selector = stage.querySelector('paper-color-picker');
await settle(selector);
equal(selector.shadowRoot.querySelector('#area').offsetHeight, 200, 'el alto');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | El punto y las franjas, en el color | `value`, `hex` | El nombre de cada control y su valor |
| Eligiendo | Arrastrar en el área, la rueda o una franja | El punto sigue al puntero, y la muestra cambia | `value-changed` | — |
| Elegido | Soltar, una tecla o el hexadecimal | El color nuevo en todos los controles | `change` | El valor nuevo |
| Con el foco del teclado | El tabulador | Un borde en el área o en la rueda, y un halo en las franjas | — | El control |
| Deshabilitado | `disabled`, o un `fieldset` deshabilitado | Todo atenuado, también lo de dentro | `disabled` | «No disponible» |

## Accesibilidad

- **Papel.** Un grupo de controles. El área y la rueda son un `slider` que dice dos valores: «65 %, 71 %», la saturación y el brillo.
- **Nombre.** Póngale `aria-label` o un `<label>`; pulsar el `<label>` lleva el foco al área. Los controles ya tienen nombre en español: los atributos acabados en `-label` y `wheel-text` lo cambian.
- **Color.** El campo hexadecimal permite elegir sin distinguir los colores. Con `no-hex`, enseñe usted el código en otro sitio.
- **Dedo.** Arrastrar en el área o en la rueda no desplaza la página.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Va del área a las franjas y al campo |
| Flechas izquierda y derecha, en el área | La saturación, de uno en uno por ciento |
| Flechas arriba y abajo, en el área | El brillo, de uno en uno por ciento |
| Mayúsculas con una flecha, en el área | De diez en diez |
| Flechas izquierda y derecha, en la rueda | El tono, de cinco en cinco grados |
| Flechas arriba y abajo, en la rueda | La saturación, de cinco en cinco por ciento |

En las franjas y en los canales, las teclas son las de `paper-slider`.

## Encaja con

- `paper-swatch-picker`: dentro es su paleta, sin escribir nada más. <!-- prueba: paper-color-picker con un paper-swatch-picker dentro: elegir un color de la paleta lo pasa al selector -->
- `paper-dialog` y `paper-tabs`: arrastrar en él no cierra el diálogo, y Escape sí. <!-- prueba: paper-color-picker en un diálogo y en pestañas: arrastrar no cierra, Escape sí -->

## Dependencias

- `iron-behaviors`: el formulario y seguir el puntero.
- `paper-input`: el campo hexadecimal.
- `paper-slider`: las franjas y los canales.
- `paper-styles`: la letra.

## Limitaciones

- `value` admite cualquier color CSS y se queda como se escribió hasta que se elige otro. `hex` da siempre el código.
- Lo que no es un color se ignora: se queda el que había.
- Solo da colores en hexadecimal. Un color fuera de sRGB se cambia por el más parecido.
- No tiene cuentagotas para tomar un color de la pantalla.

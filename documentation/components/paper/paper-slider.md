Una barra con una bola que se arrastra para elegir un valor entre dos extremos. `paper-slider-range` lleva dos bolas y elige un tramo.

## Demostración

```html playground pin editable snaps focus-halo noink disabled secondary-progress --paper-slider-height --paper-slider-active-color --paper-slider-knob-color --paper-slider-pin-color --paper-slider-container-color --paper-slider-secondary-color --paper-slider-markers-color --paper-slider-halo-color
<paper-slider value="40" step="10" max-markers="10" aria-label="Volumen">
</paper-slider>
```

## Cuándo usarlo

Cuando importa más el efecto que la cifra, y se ve al momento: un volumen, un brillo, un zoom. `paper-slider-range`, para filtrar entre un mínimo y un máximo.

| Si hace falta | Es mejor |
| --- | --- |
| Una cifra exacta | `paper-input` con `type="number"` |
| Elegir entre pocas opciones con nombre | `paper-segmented-button` o `paper-radio-group` |
| Encender o apagar | `paper-toggle-button` |
| Enseñar cuánto falta | `paper-progress` |

## Uso básico

Va de 0 a 100 si no se le dice otra cosa.

```html demo
<paper-slider value="21" aria-label="Brillo"></paper-slider>

<script type="module">
  import '@peipers/paper-slider';
</script>
```

```js check
const brillo = stage.querySelector('paper-slider');
await settle(brillo);
equal(brillo.getAttribute('aria-valuenow'), '21', 'el valor');
key(brillo, 'keydown', 'ArrowRight');
equal(brillo.value, 22, 'con el teclado');
```

## Ejemplos

### Con marcas

`step` dice de cuánto en cuánto va. `snaps` pinta los escalones, y `max-markers`, cuántos como mucho: sin él no sale ninguno.

```html demo
<paper-slider snaps max="5" max-markers="5" value="2" pin
  aria-label="Tamaño de la letra"></paper-slider>
```

```js check
const letra = stage.querySelector('paper-slider');
await settle(letra);
equal(letra.shadowRoot.querySelectorAll('.slider-marker').length, 5, 'una marca por escalón');
letra.value = 3.4;
equal(letra.value, 3, 'al escalón más cercano');
```

### Con un campo al lado

`editable` añade un campo para escribir el número. Lo que no cabe entre los extremos se ajusta.

```html demo
<paper-slider editable max="255" value="120" aria-label="Verde"></paper-slider>
```

```js check
const verde = stage.querySelector('paper-slider');
await settle(verde);
const campo = verde.shadowRoot.querySelector('paper-input');
campo.value = '300';
campo.dispatchEvent(new Event('change', { bubbles: true }));
equal(verde.value, 255, 'ajustado');
```

### Un tramo

`paper-slider-range` tiene un inicio y un fin, que no se cruzan. Pulsar la barra mueve la bola más cercana.

```html demo
<paper-slider-range editable max="500" step="5"
  value-start="50" value-end="300" aria-label="Precio"></paper-slider-range>

<script type="module">
  import '@peipers/paper-slider/paper-slider-range.js';
</script>
```

```js check
const precio = stage.querySelector('paper-slider-range');
await settle(precio);
const bola = precio.shadowRoot.querySelector('#knob-0');
key(bola, 'keydown', 'ArrowRight');
equal(precio.valueStart, 55, 'sube el inicio');
key(bola, 'keydown', 'End');
equal(`${precio.valueStart} ${precio.valueEnd}`, '300 300', 'no pasa del fin');
```

### Mientras se arrastra y al soltar

`immediate-value-change` avisa a cada paso, para ver el efecto. `change` avisa una vez, al soltar: es el sitio para guardar.

```html demo
<paper-slider id="zoom" min="50" max="200" value="100" aria-label="Zoom">
</paper-slider>
<p>Ahora: <span id="ahora">100</span> %. Guardado: <span id="guardado">100</span> %.</p>

<script type="module">
  const zoom = document.getElementById('zoom');
  const ahora = document.getElementById('ahora');
  zoom.addEventListener('immediate-value-changed', () => {
    ahora.textContent = zoom.immediateValue;
  });
  zoom.addEventListener('change', () => {
    document.getElementById('guardado').textContent = zoom.value;
  });
</script>
```

```js check
const zoom = stage.querySelector('paper-slider');
await settle(zoom);
const textos = () => [...stage.querySelectorAll('span')].map((uno) => uno.textContent).join(' ');
const bola = zoom.shadowRoot.querySelector('#sliderKnob');
const { left, width, top } = bola.getBoundingClientRect();
const dedo = { pointerId: 7, button: 0, bubbles: true, composed: true, clientY: top + 15 };
const x = left + width / 2;
bola.dispatchEvent(new PointerEvent('pointerdown', { ...dedo, clientX: x }));
window.dispatchEvent(new PointerEvent('pointermove', { ...dedo, clientX: x + 500 }));
equal(textos(), '200 100', 'arrastrando');
window.dispatchEvent(new PointerEvent('pointerup', { ...dedo, clientX: x + 500 }));
equal(textos(), '200 200', 'al soltar');
```

### En un formulario

Envía su valor con `name`. El doble envía dos entradas con el mismo nombre: el inicio y el fin.

```html demo
<form>
  <p>Distancia, en kilómetros</p>
  <paper-slider name="distancia" max="50" value="10" pin
    aria-label="Distancia, en kilómetros"></paper-slider>
  <p>Horas</p>
  <paper-slider-range name="horas" max="24" value-start="8" value-end="20" pin
    aria-label="Horas"></paper-slider-range>
  <paper-button type="reset">Restablecer</paper-button>
</form>
```

```js check
const formulario = stage.querySelector('form');
const [distancia, horas] = formulario.querySelectorAll('paper-slider, paper-slider-range');
await settle(distancia);
await settle(horas);
const enviado = () => [...new FormData(formulario)].map((uno) => uno.join('=')).join(' ');
equal(enviado(), 'distancia=10 horas=8 horas=20', 'lo que envía');
distancia.value = 30;
horas.valueEnd = 12;
formulario.reset();
equal(enviado(), 'distancia=10 horas=8 horas=20', 'vuelve al inicial');
```

## Anatomía

```html anatomy
<paper-slider editable snaps max-markers="5" step="20" value="40"
  style="width: 250px" aria-label="Volumen"></paper-slider>
```

1. **Barra** (`#sliderBar`, abajo): un `paper-progress` de 2 px. Lo recorrido va en color.
2. **Bola** (`#sliderKnob`, arriba): de 12 px, dentro de una zona de 32 px que se puede pulsar. En el mínimo es un aro.
3. **Marcas** (`.slider-marker`, izquierda): con `snaps`, una por escalón.
4. **Campo** (`#input`, derecha): con `editable`.

Al pulsar, la bola crece y sale un halo detrás. Con `pin`, en lugar de crecer, sale un globo con el valor.

## Estructura interna

```html structure
<div id="sliderContainer">
  <div class="bar-container">
    <paper-progress id="sliderBar" part="bar" aria-hidden="true"></paper-progress>
  </div>
  <!-- con snaps y max-markers -->
  <div class="slider-markers">
    <!-- una por marca -->
    <div class="slider-marker"></div>
  </div>
  <div id="sliderKnob" class="slider-knob">
    <div class="slider-knob-inner" part="knob"></div>
  </div>
</div>
<!-- con editable -->
<paper-input id="input" class="slider-input" part="input" type="number">
</paper-input>
<slot class="helpers"></slot>
```

El doble tiene una bola por extremo, y cada una es un control.

```html structure paper-slider-range
<!-- con editable, el del inicio -->
<paper-input class="slider-input" part="input"></paper-input>
<div id="sliderContainer">
  <div id="sliderBar" part="bar">
    <paper-progress exportparts="…" aria-hidden="true"></paper-progress>
  </div>
  <div id="knob-0" class="slider-knob" role="slider" aria-label="…">
    <div class="slider-knob-inner" part="knob start-knob"></div>
  </div>
  <div id="knob-1" class="slider-knob" role="slider" aria-label="…">
    <div class="slider-knob-inner" part="knob end-knob"></div>
  </div>
</div>
<!-- con editable, el del fin -->
<paper-input class="slider-input" part="input"></paper-input>
<slot class="helpers"></slot>
```

## Estilos internos

<!-- css .slider-knob-inner -->

## Personalización

Mide 200 px de ancho; con `width` se cambia. Los colores son variables, las mismas para los dos.

```html demo
<style>
  .calor {
    width: 260px;
    --paper-slider-height: 6px;
    --paper-slider-active-color: #ef6c00;
    --paper-slider-knob-color: #ef6c00;
    --paper-slider-pin-color: #ef6c00;
  }
</style>

<paper-slider class="calor" pin value="45" aria-label="Temperatura"></paper-slider>
<paper-slider-range class="calor" pin value-start="20" value-end="60"
  aria-label="Temperaturas"></paper-slider-range>
```

```js check
for (const uno of stage.querySelectorAll('.calor')) {
  await settle(uno);
  const bola = getComputedStyle(uno.shadowRoot.querySelector('.slider-knob-inner'));
  equal(bola.backgroundColor, 'rgb(239, 108, 0)', uno.localName);
}
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| En reposo | Nada | La barra y la bola en su sitio | `value` | El nombre y el valor |
| En el mínimo | Un valor igual a `min` | La bola es un aro gris | — | El valor |
| Pulsado | El ratón o el dedo, sobre la bola o la barra | La bola crece, con un halo; con `pin`, sale el globo | `expand` | — |
| Arrastrando | Mover el puntero | La bola lo sigue | `dragging`, `immediateValue`; `immediate-value-change` | — |
| Cambiado | Soltar, una tecla o el campo | La bola en el valor nuevo | `value`; `value-change`, `change` | El valor nuevo |
| Con el foco del teclado | El tabulador o una flecha | Un halo | — | El nombre, «deslizador» y el valor |
| Deshabilitado | `disabled`, o un `fieldset` deshabilitado | Gris, con la bola más pequeña | `disabled` | «No disponible» |

## Accesibilidad

- **Papel.** `role="slider"`, con `aria-valuenow`, `aria-valuemin` y `aria-valuemax`. Con `editable`, y en el doble, el elemento es un grupo, y el `slider` es cada bola.
- **Nombre.** No lo pone solo: hace falta `aria-label` o un `<label>`. En el doble, además, cada bola se llama «Desde» y «Hasta»; `start-label` y `end-label` lo cambian.
- **Valor.** Si el número solo no dice bastante, ponga usted `aria-valuetext` y cámbielo con el valor. Vale en `paper-slider` sin `editable`.
- **Dedo.** En una página que se desplaza, `ignore-bar-touch` evita mover el valor sin querer: por la barra solo vale un toque.
- **Movimiento.** Si la persona pide menos movimiento, la bola salta a su sitio.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Va a la bola; con `editable`, después al campo. En el doble, de una bola a la otra |
| Flechas derecha y arriba, Re Pág | Suben un escalón |
| Flechas izquierda y abajo, Av Pág | Bajan un escalón |
| Inicio y Fin | Van a los extremos |

De derecha a izquierda, las flechas laterales se cambian. Con `step="0"`, cada tecla mueve una centésima del intervalo.

## Encaja con

- `paper-item`: al final de una fila se llega con las flechas, y sus teclas no mueven la lista. <!-- prueba: en filas, las teclas del deslizador son suyas y a él se llega con las flechas -->
- `paper-toolbar`: toma el color de la barra. <!-- prueba: en una barra, los deslizadores toman su color y el globo se ve sobre la página -->
- `paper-menu-button`: el desplegable deja sitio para el globo, y arrastrar no lo cierra. <!-- prueba: en un desplegable, el deslizador deja sitio a su globo y cubre el botón -->
- `paper-dialog`: ocupa el ancho del diálogo, con la bola donde empieza el título. <!-- prueba: en un diálogo, el deslizador ocupa el ancho, con la bola donde el título -->
- `paper-dialog-scrollable`: el globo del primero no se corta. <!-- prueba: en la zona desplazable de un diálogo, el globo del primer deslizador no se recorta -->

## Dependencias

- `iron-behaviors`: el formulario, seguir el puntero y dejar aparte los rótulos y las insignias.
- `iron-range-behavior`: ajustar el valor a los extremos y al escalón.
- `paper-input`: el campo de `editable`.
- `paper-progress`: la barra.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-slider` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Un solo valor | También un tramo, con `paper-slider-range` |
| Una onda con el foco del teclado | Un halo fijo, también mientras se pulsa; `noink` lo quita al pulsar y `focus-halo` lo deja al soltar |
| `change` en cada pulsación, aunque el valor fuera el mismo | Solo si cambió |
| Con `step="0"` las teclas no hacían nada | Mueven una centésima del intervalo |
| Con `editable`, el campo iba dentro de un `slider`, y hay lectores que no lo enseñan | Un grupo con dos controles |
| Azul de Google | Índigo, como los demás |
| Los mixins `--paper-slider-input` y `--paper-slider-input-container-input` | Las partes `input` e `input-field` |
| Para enviarlo hacía falta `iron-form` | Va en cualquier `<form>` |

## Limitaciones

- Es siempre horizontal.
- `snaps` solo no pinta marcas: necesita `max-markers`.
- Las marcas no llevan rótulos.
- El globo enseña el número tal cual, sin unidades.

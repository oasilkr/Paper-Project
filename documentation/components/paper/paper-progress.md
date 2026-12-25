Una barra, o un anillo, que enseña cuánto se lleva de algo. También sirve cuando no se sabe cuánto falta.

## Demostración

```html playground value secondary-progress show-percentage circular indeterminate disabled --paper-progress-active-color --paper-progress-secondary-color --paper-progress-container-color --paper-progress-height --paper-progress-circular-size --paper-progress-circular-width
<paper-progress value="40" secondary-progress="70" aria-label="Descarga"></paper-progress>
```

## Cuándo usarlo

Para una tarea que tarda y de la que se sabe cuánto falta: subir un archivo, importar una lista, los pasos de un formulario.

| Si hace falta | Es mejor |
| --- | --- |
| Una espera corta, de la que no se sabe nada | `paper-spinner` |
| Que se pueda mover | `paper-slider` |
| Pasos con nombre | `paper-stepper` |

## Uso básico

`value` va de 0 a 100, si no se cambian `min` y `max`. Póngale siempre un nombre.

```html demo
<paper-progress value="40" aria-label="Subida del archivo"></paper-progress>

<script type="module">
  import '@peipers/paper-progress';
</script>
```

```js check
const barra = stage.querySelector('paper-progress');
equal(barra.ratio, 40, 'lo que lleva');
equal(barra.getAttribute('aria-valuenow'), '40', 'lo que se anuncia');
```

## Ejemplos

### Con porcentaje y texto

El porcentaje se escribe en el idioma de la página, y no dice 100 hasta acabar. Lo que se ponga dentro sale debajo.

```html demo
<style>
  .archivo { width: 100%; max-width: 320px; }
</style>

<paper-progress class="archivo transiting" show-percentage value="0" max="8"
  aria-label="Importación">Nada importado</paper-progress>
<p><paper-button id="importar" raised>Importar una</paper-button></p>

<script type="module">
  const barra = document.querySelector('.archivo');
  document.getElementById('importar').addEventListener('click', () => {
    barra.value = (barra.value + 1) % (barra.max + 1);
    barra.textContent = `${barra.value} de ${barra.max}`;
  });
</script>
```

```js check
const barra = stage.querySelector('paper-progress');
stage.querySelector('paper-button').click();
await settle(barra);
equal(barra.textContent, '1 de 8', 'el texto');
equal(barra.ratio, 12.5, 'la barra');
```

### Un anillo

```html demo
<paper-progress circular show-percentage value="65"
  aria-label="Espacio usado"></paper-progress>
<paper-progress circular indeterminate aria-label="Cargando"></paper-progress>
```

```js check
const anillo = stage.querySelector('paper-progress');
equal(`${anillo.offsetWidth} × ${anillo.offsetHeight}`, '48 × 48', 'mide 48 px');
```

### Sin saber cuánto falta

```html demo
<paper-progress indeterminate aria-label="Conectando"></paper-progress>
```

```js check
equal(stage.querySelector('paper-progress').hasAttribute('aria-valuenow'), false, 'no dice ningún valor');
```

### Dos valores a la vez

`secondary-progress` va detrás: por ejemplo, lo descargado y lo visto de un vídeo.

```html demo
<paper-progress value="30" secondary-progress="60" aria-label="Vídeo"></paper-progress>
```

```js check
const barra = stage.querySelector('paper-progress');
equal(`${barra.ratio} ${barra.secondaryRatio}`, '30 60', 'lo visto y lo descargado');
```

## Anatomía

```html anatomy x2
<paper-progress value="15" secondary-progress="45" show-percentage
  aria-label="Descarga">Quedan 3 minutos</paper-progress>
```

1. **Pista** (`#progressContainer`, arriba): el ancho entero, de 4 px de alto.
2. **Progreso** (`#primaryProgress`, izquierda): lo hecho.
3. **Progreso secundario** (`#secondaryProgress`, arriba): un segundo valor, por detrás.
4. **Porcentaje** (`#percentage`, arriba): con `show-percentage`.
5. **Texto** (`#text`, abajo): lo que se ponga dentro del elemento.

## Estructura interna

```html structure
<div id="row">
  <div id="progressContainer" part="container">
    <div id="secondaryProgress" part="secondary"></div>
    <div id="primaryProgress" part="primary"></div>
  </div>
  <!-- con show-percentage -->
  <span id="percentage" part="percentage"></span>
</div>
<div id="text" part="text"><slot></slot></div>
```

Con `circular` es un `<svg part="container">` con un círculo por valor, y el porcentaje y el texto van en su centro.

## Estilos internos

Es un bloque de 200 px, y su ancho se cambia desde fuera:

<!-- css :host { display, width, position } -->

Lo hecho es una caja del ancho entero, encogida desde la izquierda. Así moverla no descoloca nada:

<!-- css #primaryProgress { transform-origin, transform } -->

El anillo:

<!-- css :host([circular]) -->

## Personalización

```html demo
<style>
  .gruesa {
    --paper-progress-height: 12px;
    --paper-progress-active-color: #1b5e20;
    --paper-progress-container-color: #c8e6c9;
  }
  .gruesa::part(container) { border-radius: 6px; }
  .grande { --paper-progress-circular-size: 80px; --paper-progress-circular-width: 6px; }
</style>

<paper-progress class="gruesa" value="55" aria-label="Descarga"></paper-progress>
<paper-progress class="grande" circular value="55" aria-label="Descarga"></paper-progress>
```

```js check
const [gruesa, grande] = stage.querySelectorAll('paper-progress');
equal(gruesa.shadowRoot.querySelector('[part=container]').offsetHeight, 12, 'el alto');
equal(grande.offsetWidth, 80, 'el anillo');
```

Con la clase `transiting`, cada cambio se mueve en lugar de saltar. Su duración es `--paper-progress-transition-duration`.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Con valor | `value` | Lo hecho, desde la izquierda | `value-changed` y `ratio-changed` | El valor, o el texto de dentro |
| Sin saber cuánto falta | `indeterminate` | La barra va y viene; el anillo gira | `indeterminate` | Progreso, sin valor |
| Deshabilitada | `disabled` | En gris y sin animación | `disabled` | `aria-disabled="true"` |

## Accesibilidad

- **Papel.** `role="progressbar"`, con `aria-valuenow`, `aria-valuemin` y `aria-valuemax`.
- **Nombre.** No lo pone sola: hace falta `aria-label` o `aria-labelledby`.
- **Texto.** El de dentro se anuncia con `aria-valuetext`, junto al porcentaje. Si la página pone el suyo, se respeta.
- **Teclado.** No recibe el foco.
- **Movimiento.** Si la persona pide menos movimiento, los cambios saltan, y sin valor la barra late en su sitio.

## Encaja con

- `paper-item`: al final de una fila cabe, queda centrada y no la selecciona. <!-- prueba: progreso al final de una fila: cabe, va centrado y no la selecciona -->
- `paper-button` y `paper-card`: el anillo, dentro de ellos, mide lo suyo y no estorba. <!-- prueba: paper-progress circular dentro de una fila, un botón y una tarjeta: mide lo suyo y no estorba -->

## Dependencias

- `iron-range-behavior`: el valor, su mínimo, su máximo y su escalón.

## Diferencias con Polymer

Se ve y se mueve como `@polymer/paper-progress` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Solo una barra | También un anillo, con `circular` |
| El porcentaje y el texto los ponía la página | `show-percentage`, y el contenido |
| Siempre desde el mínimo | Desde donde diga `value-start` |
| El mixin `--paper-progress-container` | La parte `container` |

## Limitaciones

- Mide 200 px de ancho, como en Polymer. Para que ocupe lo que haya, `width: 100%`.
- `value` se ajusta a `step`, que es 1. Con decimales, ponga `step="0.1"`, o `step="0"` para cualquiera.

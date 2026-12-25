Indica que algo está en marcha y no se sabe cuánto falta. `paper-spinner` alterna cuatro colores; `paper-spinner-lite` es de uno. Los dos admiten otras formas, pueden arrancar con un botón y pararse solos.

## Demostración

```html playground variant=ring|dual|comet|dots|bounce|bars active --paper-spinner-layer-1-color --paper-spinner-layer-2-color --paper-spinner-layer-3-color --paper-spinner-layer-4-color --paper-spinner-track-color --paper-spinner-track-opacity --paper-spinner-stroke-width --paper-spinner-duration
<paper-spinner active alt="Cargando"></paper-spinner>
```

## Cuándo usarlo

Para una espera corta de la que no se sabe el final: buscar, guardar, abrir algo. Si dura menos de un segundo, es mejor no poner nada.

| Si hace falta | Es mejor |
| --- | --- |
| Enseñar cuánto falta | `paper-progress` |
| Una barra de lado a lado, encima de lo que carga | `paper-progress` con `indeterminate` |
| Decir que ya ha terminado | `paper-toast` o `paper-snackbar` |

## Uso básico

Gira mientras `active` está puesto. `alt` dice qué se espera a quien no lo ve.

```html demo
<paper-spinner active alt="Cargando los contactos"></paper-spinner>

<script type="module">
  import '@peipers/paper-spinner';
</script>
```

```js check
const espera = stage.querySelector('paper-spinner');
equal(espera.getAttribute('aria-label'), 'Cargando los contactos', 'su nombre');
equal(espera.offsetWidth, 28, 'mide 28 px');
```

## Ejemplos

### Con un botón, sin script

`for` lo pone en marcha al pulsar ese elemento, y `seconds` lo detiene. Al pasar ese tiempo emite `paper-spinner-done`.

```html demo
<paper-button id="buscar" raised>Buscar</paper-button>
<paper-spinner for="buscar" seconds="2" alt="Buscando"></paper-spinner>
```

```js check
const espera = stage.querySelector('paper-spinner');
stage.querySelector('paper-button').click();
equal(espera.active, true, 'gira al pulsar');
espera.active = false;
```

### Mientras dura una tarea

```html demo
<paper-button id="guardar" raised>Guardar</paper-button>
<paper-spinner-lite id="guardando" alt="Guardando"></paper-spinner-lite>

<script type="module">
  import '@peipers/paper-spinner/paper-spinner-lite.js';

  const boton = document.getElementById('guardar');
  const espera = document.getElementById('guardando');
  const guardar = () => new Promise((listo) => setTimeout(listo, 1500));

  boton.addEventListener('click', async () => {
    boton.disabled = espera.active = true;
    await guardar();
    boton.disabled = espera.active = false;
  });
</script>
```

```js check
const boton = stage.querySelector('paper-button');
const espera = stage.querySelector('paper-spinner-lite');
boton.click();
equal(`${boton.disabled} ${espera.active}`, 'true true', 'en marcha');
await until(() => !espera.active, 'termina');
equal(boton.disabled, false, 'el botón vuelve');
```

### Otras formas

```html demo
<style>
  .formas { display: flex; flex-wrap: wrap; gap: 24px; }
</style>

<div class="formas">
  <paper-spinner-lite active alt="Cargando" variant="ring"></paper-spinner-lite>
  <paper-spinner-lite active alt="Cargando" variant="dual"></paper-spinner-lite>
  <paper-spinner-lite active alt="Cargando" variant="comet"></paper-spinner-lite>
  <paper-spinner-lite active alt="Cargando" variant="dots"></paper-spinner-lite>
  <paper-spinner-lite active alt="Cargando" variant="bounce"></paper-spinner-lite>
  <paper-spinner-lite active alt="Cargando" variant="bars"></paper-spinner-lite>
</div>
```

```js check
for (const one of stage.querySelectorAll('paper-spinner-lite')) {
  equal(Boolean(one.shadowRoot.querySelector(`.shape.${one.variant}`)), true, one.variant);
}
```

## Anatomía

```html anatomy x5
<paper-spinner-lite active alt="Cargando" variant="ring"></paper-spinner-lite>
```

1. **Caja** (`#spinnerContainer`, izquierda): de 28 px. En la forma original es la que gira.
2. **Aro** (`.track`, abajo): solo en `ring`, del mismo color, más tenue.
3. **Arco** (`.arc`, arriba): la parte que se mueve.

## Estructura interna

Una capa por color; `paper-spinner-lite` tiene una sola.

```html structure paper-spinner-lite
<div id="spinnerContainer" part="container">
  <div class="spinner-layer">
    <div class="circle-clipper left"><div class="circle"></div></div>
    <div class="circle-clipper right"><div class="circle"></div></div>
  </div>
</div>
<slot></slot>
```

Con `variant`, dentro de la caja hay un `.shape` con el dibujo de esa forma. El `<slot>` es solo para un `paper-tooltip` o un `paper-badge`: otra cosa que se ponga dentro no se ve.

## Estilos internos

<!-- css paper-spinner-lite :host { display, vertical-align, width, height } -->

Cada capa llena la caja y toma su color de una variable. Parada, no se ve:

<!-- css paper-spinner-lite .spinner-layer -->

## Personalización

El tamaño es el del elemento. Los colores, el grosor y el ritmo tienen variables.

```html demo
<style>
  .grande { width: 56px; height: 56px; --paper-spinner-stroke-width: 6px; }
  .verde { --paper-spinner-color: #1b5e20; }
</style>

<paper-spinner class="grande" active alt="Cargando"></paper-spinner>
<paper-spinner-lite class="verde" active alt="Cargando"></paper-spinner-lite>
```

```js check
const capa = stage.querySelector('.verde').shadowRoot.querySelector('.spinner-layer');
equal(getComputedStyle(capa).color, 'rgb(27, 94, 32)', 'su color');
equal(stage.querySelector('.grande').offsetWidth, 56, 'su tamaño');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Parado | Nada | No se ve, pero ocupa su sitio | `active` es `false` | Nada: `aria-hidden` |
| Girando | `active`, o pulsar el elemento de `for` | Gira | `active` es `true` | Progreso, con su nombre |
| Parando | Quitar `active` | Se desvanece en 400 ms | `active` es `false` | Nada |
| Acabado | El tiempo de `seconds` | Se desvanece | `paper-spinner-done` | Nada |

## Accesibilidad

- **Papel.** `role="progressbar"` sin valor: en marcha, sin saber cuánto falta.
- **Nombre.** Es `alt`. Si no se pone, vale `loading`, en inglés: escríbalo siempre en el idioma de la página. Con `alt=""` se toma por un adorno.
- **Aviso.** Que empiece o acabe no se anuncia solo. Si importa, dígalo con `paper-toast` o en un texto con `role="status"`.
- **Teclado.** No recibe el foco.
- **Movimiento.** Gira también si la persona pide menos movimiento: parado no diría nada.

## Encaja con

- `paper-item`: al final de una fila cabe, queda centrado y no la selecciona. <!-- prueba: espera al final de una fila: cabe, va centrado y no la selecciona -->
- `paper-button`: lo pone en marcha con `for`, sin script. <!-- prueba: for: pulsar el botón lo arranca y seconds lo para, sin script -->
- `paper-checkbox` y `paper-toggle-button`: en la misma línea de texto, a la misma altura. <!-- prueba: en una línea, casillas, opciones, interruptores, botones y esperas van centrados -->

## Dependencias

- `iron-behaviors`: el sitio de los rótulos y las insignias.

## Diferencias con Polymer

Se ve y gira como `@polymer/paper-spinner` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Una sola forma | Seis más, con `variant` |
| Se encendía y se apagaba con un script | También con `for` y `seconds` |
| `paper-spinner-behavior` y los estilos se importaban aparte | Son cosa suya |

## Limitaciones

- No tapa lo que hay debajo ni impide pulsarlo: deshabilite el botón mientras dura la espera.
- Parado sigue ocupando su sitio, para que la página no se mueva. Para que no lo ocupe, `hidden`.
- `for` busca en su mismo documento o shadow root.

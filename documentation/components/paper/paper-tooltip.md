Una etiqueta pequeña que sale al pasar el puntero por algo o al darle el foco. Dice qué es o qué hace, en pocas palabras.

## Demostración

Pase el puntero por el botón, o llegue a él con el tabulador.

```html playground position=bottom|top|left|right animation=fade|scale|slide-down|none offset --paper-tooltip-background --paper-tooltip-text-color --paper-tooltip-opacity --paper-tooltip-delay-in --paper-tooltip-duration-in
<paper-button raised>
  Guardar
  <paper-tooltip>Guarda y sigue editando</paper-tooltip>
</paper-button>
```

## Cuándo usarlo

Para poner nombre a un botón que solo tiene un icono, o para una aclaración corta de la que se puede prescindir.

| Si hace falta | Es mejor |
| --- | --- |
| Algo que hay que leer para seguir | Escribirlo en la página |
| Botones o enlaces dentro | `paper-menu-button` o un diálogo |
| Avisar de algo que ha pasado | `paper-toast` o `paper-snackbar` |

En una pantalla táctil no hay puntero que pasar: no ponga aquí nada imprescindible.

## Uso básico

Se pone dentro de lo que explica, o en cualquier sitio con `for`.

```html demo
<paper-icon-button icon="print" alt="Imprimir">
  <paper-tooltip>Imprimir</paper-tooltip>
</paper-icon-button>

<paper-button id="exportar">Exportar</paper-button>
<paper-tooltip for="exportar">En PDF, con la fecha de hoy</paper-tooltip>

<script type="module">
  import '@peipers/paper-tooltip';
  import '@peipers/paper-button';
  import '@peipers/paper-icon-button';
  import '@peipers/iron-icons';
</script>
```

```js check
const boton = stage.querySelector('#exportar');
const ayuda = stage.querySelector('[for=exportar]');
await settle(ayuda);
equal(ayuda.target, boton, 'su botón');
equal(boton.getAttribute('aria-describedby'), ayuda.id, 'lo describe');
```

## Ejemplos

### De qué lado sale

```html demo
<style>
  .lados { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
</style>

<div class="lados">
  <paper-button>Arriba<paper-tooltip position="top">Arriba</paper-tooltip></paper-button>
  <paper-button>Abajo<paper-tooltip>Es el de siempre</paper-tooltip></paper-button>
  <paper-button>
    Izquierda<paper-tooltip position="left">A un lado</paper-tooltip>
  </paper-button>
  <paper-button>
    Derecha<paper-tooltip position="right">Al otro</paper-tooltip>
  </paper-button>
</div>
```

```js check
const [arriba] = stage.querySelectorAll('paper-tooltip');
arriba.show();
const boton = arriba.target.getBoundingClientRect();
equal(arriba.getBoundingClientRect().bottom <= boton.top - 13, true, 'encima, a 14 px');
arriba.hide();
```

### Que no se salga de la ventana

Con `fit-to-visible-bounds` cambia de lado o se corre si no cabe.

```html demo
<paper-button>
  Al borde
  <paper-tooltip position="left" fit-to-visible-bounds>
    Un texto largo que en una pantalla estrecha no cabría a la izquierda
  </paper-tooltip>
</paper-button>
```

```js check
const ayuda = stage.querySelector('paper-tooltip');
ayuda.show();
const { left, right } = ayuda.getBoundingClientRect();
equal(left >= 0 && right <= document.documentElement.clientWidth, true, 'dentro');
ayuda.hide();
```

### Sin espera

```html demo
<paper-button>
  Al momento
  <paper-tooltip animation-delay="0" animation="none">Sin esperar</paper-tooltip>
</paper-button>
```

```js check
const ayuda = stage.querySelector('paper-tooltip');
const dentro = ayuda.shadowRoot.querySelector('[part=tooltip]');
ayuda.show();
await until(() => getComputedStyle(dentro).opacity === '0.9', 'a la vista');
ayuda.hide();
```

### Cuando lo diga la página

Con `manual-mode` no hace caso del puntero ni del foco.

```html demo
<paper-button id="copiar">Copiar</paper-button>
<paper-tooltip id="copiado" for="copiar" manual-mode animation-delay="0">
  Copiado
</paper-tooltip>

<script type="module">
  const copiado = document.getElementById('copiado');
  document.getElementById('copiar').addEventListener('click', () => {
    copiado.show();
    setTimeout(() => copiado.hide(), 1500);
  });
</script>
```

```js check
const dentro = stage.querySelector('#copiado').shadowRoot.querySelector('[part=tooltip]');
stage.querySelector('#copiar').click();
await until(() => getComputedStyle(dentro).display === 'block', 'sale al pulsar');
await until(() => getComputedStyle(dentro).display === 'none', 'y se va');
```

## Anatomía

```html anatomy
<paper-button raised>
  Guardar
  <paper-tooltip manual-mode animation="none" animation-delay="0">Guarda y sigue</paper-tooltip>
</paper-button>
```

```js anatomy
document.querySelector('paper-tooltip').show();
```

1. **Su elemento** (`:host`, arriba): el que lo contiene, o el de `for`.
2. **Etiqueta** (`::part(tooltip)`, abajo): a 14 px de él, con esquinas de 2 px y letra de 10.

## Estructura interna

```html structure
<div id="tooltip" part="tooltip" class="hidden"><slot></slot></div>
```

`hidden` se quita mientras está a la vista.

## Estilos internos

<!-- css :host -->

<!-- css #tooltip -->

## Personalización

```html demo
<style>
  .grande { --paper-tooltip-background: #1a237e; --paper-tooltip-opacity: 1; }
  .grande::part(tooltip) { font-size: 14px; line-height: 20px; }
</style>

<paper-button>
  Más grande
  <paper-tooltip class="grande" animation="none">Se lee mejor</paper-tooltip>
</paper-button>
```

```js check
const dentro = stage.querySelector('paper-tooltip').shadowRoot.querySelector('[part=tooltip]');
equal(getComputedStyle(dentro).fontSize, '14px', 'la letra');
equal(getComputedStyle(dentro).backgroundColor, 'rgb(26, 35, 126)', 'el fondo');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Oculto | Nada | Nada | — | Su texto, como descripción de su elemento |
| Esperando | El puntero o el foco | Nada durante 500 ms | — | Lo mismo |
| A la vista | Pasada la espera, o `show()` | Aparece junto a su elemento | — | Lo mismo |
| Yéndose | Salir, pulsar, Escape o `hide()` | Se desvanece | — | Nada |

Vacío no sale.

## Accesibilidad

- **Descripción.** Su texto se une al elemento con `aria-describedby`, sin quitar lo que ya tuviera. Si repite su nombre, no se une: se oiría dos veces.
- **No pone nombre.** Un botón de icono sigue necesitando su `alt` o su `aria-label`.
- **Se puede leer con calma.** El puntero puede pasar sobre él sin que se vaya, y no se va solo.
- **Movimiento.** Si la persona pide menos movimiento, solo se funde.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Sale al llegar el foco a su elemento |
| Escape | Lo quita. Lo que haya debajo, como un diálogo, se cierra con la siguiente |

## Encaja con

- Casi todas las piezas: puesto dentro se ve y no cambia su tamaño. <!-- prueba: un rótulo puesto dentro de cualquier pieza se ve y no cambia su tamaño -->
- `paper-toolbar`, `paper-input`, `paper-tabs` y `paper-listbox`: puesto al lado, con `for`, también se ve, y no cuenta como un elemento más. <!-- prueba: un rótulo hermano se ve también en barra, sufijo, disparador, filas, pestañas y páginas -->
- `paper-dialog`: no le cambia los márgenes. <!-- prueba: un rótulo antes o después del contenido no cambia los márgenes del diálogo -->
- `paper-toggle-button`: no lo toma por su etiqueta. <!-- prueba: el interruptor no toma un rótulo por etiqueta -->
- Un elemento que llega después, o se cambia por otro con el mismo `id`: lo encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-tooltip, for -->

## Dependencias

- `iron-behaviors`: encontrar su elemento por el `id`.
- `paper-styles`: la letra y el borde con los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se mueve como `@polymer/paper-tooltip` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Los mixins `--paper-tooltip` y `--paper-tooltip-animation` | La parte `tooltip` |
| La animación se elegía con el nombre de sus clases | También con `animation` |
| No describía a su elemento | Lo describe |
| Se iba al llevar el puntero hacia él | Se queda, y Escape lo quita |
| `animationConfig` y `marginTop`, ya en desuso | No están: `animation` y `offset` |

## Limitaciones

- Va dentro de la página, no por encima de todo: si lo que lo contiene recorta con `overflow: hidden`, a él también.
- Su letra mide 10 px, como en Polymer. Para textos que haya que leer, agrándela.
- Si su elemento cambia de sitio con él a la vista, no lo sigue: llame a `updatePosition()`.

Una hoja de papel con sombra que agrupa lo que va junto: un título, una imagen, un texto y sus acciones.

## Demostración

```html playground heading elevation=0|1|2|3|4|5 animated-shadow --paper-card-background-color --paper-card-header-color
<paper-card heading="Café de la mañana">
  <div class="card-content">Abierto de lunes a sábado.</div>
  <div class="card-actions"><paper-button>Reservar</paper-button></div>
</paper-card>
```

## Cuándo usarlo

Para reunir varias cosas de un mismo asunto y separarlas del resto. Si todo en la página va en tarjetas, ninguna destaca.

| Si hace falta | Es mejor |
| --- | --- |
| Muchas cosas iguales, para recorrerlas | `paper-listbox` o `paper-table` |
| Interrumpir para preguntar algo | `paper-dialog` |
| Algo que se abre y se cierra | `paper-expansion-panel` |
| Pasar de una tarjeta a otra | `paper-carousel` o `paper-card-stack` |

## Uso básico

El contenido va en `.card-content` y los botones en `.card-actions`. Las dos clases ya tienen sus márgenes.

```html demo
<paper-card heading="Pedido 1042">
  <div class="card-content">Tres artículos. Llega el jueves.</div>
  <div class="card-actions"><paper-button>Ver el pedido</paper-button></div>
</paper-card>

<script type="module">
  import '@peipers/paper-card';
</script>
```

```js check
const tarjeta = stage.querySelector('paper-card');
equal(tarjeta.getAttribute('aria-label'), 'Pedido 1042', 'su nombre es el título');
equal(getComputedStyle(stage.querySelector('.card-content')).paddingLeft, '16px', 'sus márgenes');
```

## Ejemplos

### Con una imagen

El título va encima de la imagen: elija un color que se lea bien sobre ella.

```html demo
<style>
  .puerto { width: 300px; --paper-card-header-color: #fff; }
</style>

<paper-card class="puerto" heading="El puerto" alt="Un puerto con barcos"
  image="../../../../elements/demo-assets/harbor.svg">
  <div class="card-content">Paseo de dos horas, salida a las diez.</div>
</paper-card>
```

```js check
const tarjeta = stage.querySelector('paper-card');
const imagen = tarjeta.shadowRoot.querySelector('[part=image]');
await until(() => imagen.offsetHeight > 50, 'la imagen carga');
equal(imagen.offsetWidth, 300, 'ocupa el ancho');
```

### La sombra

```html demo
<style>
  .sombras { display: flex; flex-wrap: wrap; gap: 24px; }
</style>

<div class="sombras">
  <paper-card elevation="0"><div class="card-content">0</div></paper-card>
  <paper-card elevation="1"><div class="card-content">1</div></paper-card>
  <paper-card elevation="2"><div class="card-content">2</div></paper-card>
  <paper-card elevation="3"><div class="card-content">3</div></paper-card>
  <paper-card elevation="4"><div class="card-content">4</div></paper-card>
  <paper-card elevation="5"><div class="card-content">5</div></paper-card>
</div>
```

```js check
const sombras = [...stage.querySelectorAll('paper-card')].map((one) => getComputedStyle(one).boxShadow);
equal(sombras[0], 'none', 'la 0 no tiene');
equal(new Set(sombras).size, 6, 'todas distintas');
```

### Con una lista

```html demo
<paper-card style="width: 280px">
  <paper-listbox aria-label="Cuentas" selected="0">
    <paper-item>Personal</paper-item>
    <paper-item>Trabajo</paper-item>
  </paper-listbox>
</paper-card>
```

```js check
stage.querySelectorAll('paper-item')[1].click();
equal(stage.querySelector('paper-listbox').selected, 1, 'se elige');
```

## Anatomía

```html anatomy
<paper-card heading="Pedido 1042" style="width: 200px">
  <div class="card-content">Llega el jueves.</div>
  <div class="card-actions">Ver el pedido</div>
</paper-card>
```

1. **Superficie** (`:host`, izquierda): la hoja, con su sombra y esquinas de 2 px.
2. **Título** (`::part(title)`, arriba): de 24 px, con 16 alrededor.
3. **Contenido** (`.card-content`, derecha): con 16 px alrededor.
4. **Acciones** (`.card-actions`, abajo): separadas por una línea.

## Estructura interna

```html structure
<div class="header" part="header">
  <iron-image part="image"></iron-image>
  <div part="title" class="title-text"></div>
</div>
<slot></slot>
```

Sin `image` y sin `heading` la cabecera no ocupa.

## Estilos internos

<!-- css :host -->

Con imagen, el título se pone sobre ella, abajo:

<!-- css .header .title-text.over-image -->

Lo que ponen las dos clases del contenido:

<!-- css ::slotted(.card-content) -->

<!-- css ::slotted(.card-actions) -->

## Personalización

Mide lo que su contenido. El ancho y los márgenes de fuera se ponen con CSS normal.

```html demo
<style>
  .nota {
    color-scheme: light;
    color: #212121;
    width: 260px;
    --paper-card-background-color: #fff8e1;
    --paper-card-header-color: #5d4037;
  }
  .nota::part(title) { font-size: 20px; }
</style>

<paper-card class="nota" heading="Recuerde">
  <div class="card-content">Regar las plantas del balcón.</div>
</paper-card>
```

```js check
const nota = stage.querySelector('paper-card');
equal(getComputedStyle(nota).backgroundColor, 'rgb(255, 248, 225)', 'el fondo');
equal(getComputedStyle(nota.shadowRoot.querySelector('[part=title]')).fontSize, '20px', 'el título');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | La sombra 1 | `elevation` | Con título, un grupo con ese nombre |
| Levantada | Cambiar `elevation` | La sombra; poco a poco con `animated-shadow` | `elevation` | Nada |

## Accesibilidad

- **Papel.** Con `heading` es un grupo (`role="group"`) con ese nombre. Sin él no se anuncia; su contenido, sí. Si la página pone su propio `role` o `aria-label`, se respetan.
- **Título.** Se ve como un título, pero no lo es para quien salta de uno a otro con el lector de pantalla. Si hace falta, ponga un `<h2>` dentro en lugar de `heading`.
- **Imagen.** Escriba en `alt` qué se ve en ella.
- **Teclado.** No recibe el foco: lo reciben sus botones.

## Encaja con

- `paper-avatar`: dentro de ella, a su tamaño. <!-- prueba: paper-avatar en una fila con insignia, y en una tarjeta -->
- `paper-divider`: ocupa su ancho. <!-- prueba: paper-divider: entre las opciones de un menú no es una opción; en una tarjeta ocupa el ancho -->
- `paper-tree`: elegir y desplegar son cosa del árbol. <!-- prueba: paper-tree en una tarjeta, en pestañas y en una fila: elegir y desplegar son del árbol -->
- `iron-autogrow-textarea`: cabe aunque sea estrecha. <!-- prueba: iron-autogrow-textarea cabe en una tarjeta estrecha -->

## Dependencias

- `iron-image`: la imagen de la cabecera.
- `paper-styles`: las sombras.

## Diferencias con Polymer

Se ve como `@polymer/paper-card` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El mixin `--paper-card` | CSS normal sobre `paper-card` |
| Los mixins `--paper-card-header`, `--paper-card-header-text` y `--paper-card-header-image` | Las partes `header`, `title` e `image` |
| Los mixins `--paper-card-content` y `--paper-card-actions` | CSS normal sobre `.card-content` y `.card-actions` |

## Limitaciones

- `.card-content` y `.card-actions` tienen que ser hijos directos.
- No se pulsa: para que toda ella responda, póngale un `paper-ripple` y un enlace o un botón de verdad.

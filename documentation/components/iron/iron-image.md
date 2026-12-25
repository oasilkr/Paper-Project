Una imagen que llena su caja o se ve entera en ella, sin deformarse. Mientras carga puede enseñar otra, y avisa si falla.

## Demostración

```html playground sizing=cover|contain position=center|top|bottom|left|right width height preload fade
<iron-image src="../../../../elements/demo-assets/harbor.svg" alt="Puerto"
  sizing="cover" width="200" height="140"></iron-image>
```

## Cuándo usarlo

| Si la imagen | Es mejor |
| --- | --- |
| Se ve a su tamaño, sin más | `<img>` |
| Es de una persona | `paper-avatar` |
| Es un icono | `iron-icon` |
| Encabeza una tarjeta | El `image` de `paper-card`: la usa por dentro |
| Son varias que se pasan | `paper-carousel` |

## Uso básico

```html demo
<iron-image src="../../../../elements/demo-assets/house.svg" alt="Casa con jardín"
  sizing="cover" width="240" height="160"></iron-image>

<script type="module">
  import '@peipers/iron-image';
</script>
```

```js check
const imagen = stage.querySelector('iron-image');
await until(() => imagen.loaded, 'carga');
equal([imagen.offsetWidth, imagen.offsetHeight].join(), '240,160', 'su caja');
```

Con `sizing` hay que darle un tamaño, con `width` y `height` o desde el CSS. Sin `sizing` es una imagen corriente.

## Ejemplos

### Llenar la caja o verse entera

```html demo
<iron-image class="cuadro" sizing="cover" alt="Taza, recortada"
  src="../../../../elements/demo-assets/coffee.svg"></iron-image>
<iron-image class="cuadro" sizing="contain" alt="Taza, entera"
  src="../../../../elements/demo-assets/coffee.svg"></iron-image>

<style>
  .cuadro { width: 100px; height: 160px; background: #e0e0e0; }
</style>
```

```js check
const caja = (imagen) => imagen.shadowRoot.querySelector('[part=sized]');
const [llena, entera] = stage.querySelectorAll('iron-image');
await until(() => llena.loaded && entera.loaded, 'las dos');
equal(getComputedStyle(caja(llena)).backgroundSize, 'cover', 'recorta lo que sobra');
equal(getComputedStyle(caja(entera)).backgroundSize, 'contain', 'deja ver el fondo');
```

### Otra mientras carga

`preload` deja ver el fondo, o la imagen de `placeholder`. Con `fade` se va desvaneciéndose. `prevent-load` espera hasta que usted diga.

```html demo
<iron-image id="lenta" alt="Rosquilla" width="200" height="140" sizing="cover"
  preload fade prevent-load style="background: #c5cae9"
  src="../../../../elements/demo-assets/donut.svg"></iron-image>
<paper-button id="cargar" raised>Cargar</paper-button>

<script type="module">
  document.getElementById('cargar').addEventListener('click', () => {
    document.getElementById('lenta').preventLoad = false;
  });
</script>
```

```js check
const lenta = stage.querySelector('iron-image');
const provisional = lenta.shadowRoot.querySelector('[part=placeholder]');
await until(() => provisional.checkVisibility(), 'se ve la provisional');
equal(lenta.loaded, false, 'aún no la ha pedido');
stage.querySelector('paper-button').click();
await until(() => lenta.loaded && getComputedStyle(provisional).opacity === '0', 'se desvanece');
```

### Si no se puede cargar

```html demo
<iron-image id="perdida" alt="Foto de la ficha" src="data:,"></iron-image>
<paper-chip id="dicho" icon="image:broken-image">Cargando</paper-chip>

<script type="module">
  const perdida = document.getElementById('perdida');
  const dicho = document.getElementById('dicho');
  const mira = () => {
    if (perdida.error) dicho.textContent = 'Sin foto';
  };
  perdida.addEventListener('error-changed', mira);
  mira();
</script>
```

```js check
await until(() => stage.querySelector('paper-chip').textContent === 'Sin foto', 'avisa');
```

## Anatomía

```html anatomy
<iron-image src="../../../../elements/demo-assets/harbor.svg" alt="Puerto"
  sizing="cover" width="200" height="140"></iron-image>
```

1. **Caja** (`:host`, izquierda): lo que mida. Recorta lo que se sale.
2. **Imagen** (`::part(sized)`, derecha): con `sizing`, el fondo de esta parte; sin él, el `<img>` de `::part(img)`.

Encima va la imagen provisional, `::part(placeholder)`, mientras hace falta.

## Estructura interna

```html structure
<div id="sizedImgDiv" part="sized"></div>
<img id="img" part="img">
<div id="placeholder" part="placeholder"></div>
<slot class="helpers"></slot>
```

El `<img>` está siempre: con `sizing` no se ve, pero es quien dice si ha cargado. Lo que se ve entonces es la primera caja, con la imagen de fondo, `role="img"` y el texto de `alt`.

## Estilos internos

<!-- css :host -->

<!-- css #sizedImgDiv -->

La provisional está encima de la imagen, con el mismo fondo que la caja, y al final se vuelve transparente:

<!-- css #placeholder -->

<!-- css #placeholder.faded-out -->

## Personalización

El tamaño, las esquinas y el fondo son los del elemento. `--iron-image-width` y `--iron-image-height` son los del `<img>`, cuando no hay `sizing`.

```html demo
<style>
  .redonda { width: 120px; height: 120px; border-radius: 50%; }
  .ancha { width: 240px; --iron-image-width: 100%; }
</style>

<iron-image class="redonda" sizing="cover" alt="Taza"
  src="../../../../elements/demo-assets/coffee.svg"></iron-image>
<iron-image class="ancha" alt="Casa"
  src="../../../../elements/demo-assets/house.svg"></iron-image>
```

```js check
const ancha = stage.querySelector('.ancha');
await until(() => ancha.loaded, 'carga');
equal(ancha.shadowRoot.querySelector('img').offsetWidth, 240, 'llena el ancho');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cargando | `src` | Con `preload`, la provisional | `loading` | La imagen, con su `alt` |
| Cargada | Termina de llegar | La imagen | `loaded` | La imagen, con su `alt` |
| Con error | No llega, o no es una imagen | Nada, o la provisional con `preload` | `error` | La imagen, con su `alt` |
| Esperando | `prevent-load` | Con `preload`, la provisional | `loading` es `false` | La imagen, con su `alt` |

## Accesibilidad

- **`alt`**: diga lo que se ve. Si es un adorno, `alt=""` y no se anuncia.
- **Sin `alt`** y con `sizing`, se anuncia el nombre del archivo, que rara vez dice algo.
- **El fundido** solo cambia la opacidad: nada se mueve.
- **Al imprimir**, el navegador puede quitar los fondos, y con `sizing` la imagen es uno.

## Encaja con

- `paper-card`: su `image` es una. <!-- prueba: image: usa iron-image, la muestra y pone el título encima -->

## Dependencias

- `iron-behaviors`: la ranura en que se ven un rótulo o una insignia.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/iron-image` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `--iron-image-placeholder`, un mixin | `::part(placeholder)` |
| `width` y `height`, solo en píxeles si eran un número | También cualquier medida de CSS: `50%`, `12rem` |
| Con `sizing` y sin texto que decir, una imagen sin nombre | No se anuncia |

## Limitaciones

- No espera a que la imagen esté cerca de verse: la pide al ponerla en la página. Para eso, `prevent-load` o un `<img loading="lazy">`.
- No elige entre varios tamaños, como `srcset`.
- Con `sizing` no se puede guardar la imagen con el botón derecho: es un fondo.

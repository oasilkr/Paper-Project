Un icono de 24 px, del color del texto. Se elige por su nombre, de los que trae `iron-icons` o de un conjunto suyo.

## Demostración

```html playground icon=favorite|home|search|settings|maps:place|social:person --iron-icon-fill-color --iron-icon-width --iron-icon-height --iron-icon-stroke-color
<iron-icon icon="favorite"></iron-icon>
```

## Cuándo usarlo

| Si el icono | Es mejor |
| --- | --- |
| Se pulsa | `paper-icon-button` |
| Es la foto o las iniciales de alguien | `paper-avatar` |
| Lleva un número encima | `iron-icon` con `paper-badge` |
| Es una imagen grande | `iron-image` |

## Uso básico

```html demo
<iron-icon icon="home"></iron-icon>
<iron-icon icon="maps:place"></iron-icon>

<script type="module">
  import '@peipers/iron-icon';
  import '@peipers/iron-icons';
  import '@peipers/iron-icons/maps-icons.js';
</script>
```

```js check
for (const icono of stage.querySelectorAll('iron-icon')) {
  await until(() => icono.shadowRoot.querySelector('svg'), icono.icon);
}
```

`iron-icon` no trae ningún dibujo. `home` está en `@peipers/iron-icons`; lo que lleva dos puntos, en el módulo de su conjunto: `maps:place` en `maps-icons`.

## Ejemplos

### Con su texto

Toma el color del texto, y su altura lo centra en la línea.

```html demo
<p style="color: light-dark(#2e7d32, #a5d6a7)">
  <iron-icon icon="check-circle"></iron-icon> Pagado
</p>
<p style="color: light-dark(#c62828, #ff8a65)">
  <iron-icon icon="error"></iron-icon> Vencido
</p>
```

```js check
const color = (icono) => getComputedStyle(icono).fill;
const [pagado, vencido] = stage.querySelectorAll('iron-icon');
equal([color(pagado), color(vencido)].join(' '), 'rgb(46, 125, 50) rgb(198, 40, 40)', 'el del texto');
```

### Con un número

```html demo
<iron-icon icon="mail" role="img" aria-label="Correo: 3 sin leer">
  <paper-badge label="3"></paper-badge>
</iron-icon>
```

```js check
const cuenta = stage.querySelector('paper-badge');
await until(() => cuenta.getBoundingClientRect().width > 0, 'se ve');
```

### Su propia imagen

```html demo
<iron-icon class="taza" src="../../../../elements/demo-assets/coffee.svg"></iron-icon>
<style>
  .taza { --iron-icon-width: 48px; --iron-icon-height: 48px; }
</style>
```

```js check
const icono = stage.querySelector('iron-icon');
await until(() => icono.shadowRoot.querySelector('img')?.naturalWidth, 'la imagen');
equal(icono.offsetWidth, 48, 'a su tamaño');
```

Una imagen trae sus colores: el del texto no la cambia. Para que cambie, haga un conjunto con `iron-iconset-svg`.

## Anatomía

```html anatomy x3
<iron-icon icon="favorite"></iron-icon>
```

1. **Caja** (`:host`, izquierda): de 24 px, centrada con la línea de texto.
2. **Dibujo** (`svg`, derecha): lo pone el conjunto de iconos. Con `src` es un `<img>`.

## Estructura interna

```html structure
<svg viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" focusable="false" style="…">
  <g><path d="…"></path></g>
</svg>
<slot class="helpers"></slot>
```

En el hueco solo se ve un `paper-badge` o un `paper-tooltip`.

## Estilos internos

<!-- css :host -->

## Personalización

```html demo
<style>
  .grande { --iron-icon-width: 48px; --iron-icon-height: 48px; }
  .hueco { --iron-icon-fill-color: none; --iron-icon-stroke-color: #c62828; }
</style>

<iron-icon class="grande" icon="favorite"></iron-icon>
<iron-icon class="grande hueco" icon="favorite"></iron-icon>
```

```js check
const [grande, hueco] = stage.querySelectorAll('iron-icon');
equal(grande.offsetWidth, 48, 'el tamaño');
equal(getComputedStyle(hueco).stroke, 'rgb(198, 40, 40)', 'el trazo');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Con dibujo | `icon`, si su conjunto está cargado | El dibujo | `icon` | Nada |
| Con imagen | `src`, sin `icon` | La imagen | `src` | Nada |
| Sin conjunto | `icon`, si aún no está cargado | Su hueco. Se dibuja solo al llegar | `icon` | Nada |

## Accesibilidad

- **Es un adorno.** No se anuncia, y así debe ser cuando lo acompaña un texto.
- **Si va solo y dice algo**, déle un nombre: `role="img"` y `aria-label`.
- **No se pulsa.** Para eso, `paper-icon-button`, que recibe el foco y exige un nombre.
- **El color no basta.** El icono ayuda a quien no distingue un verde de un rojo.

## Encaja con

- `iron-icons`: el conjunto de serie, sin prefijo, y los demás con él. <!-- prueba: iron-icon usa el conjunto por defecto y los demás -->
- `iron-iconset-svg`: un conjunto suyo. <!-- prueba: se registra, queda oculto e iron-icon lo dibuja -->
- `iron-iconset`: los iconos de una imagen. <!-- prueba: iron-icon y paper-icon-button lo usan -->
- Un conjunto que se carga después: se dibuja al llegar. <!-- prueba: un conjunto que se registra después -->

## Dependencias

- `iron-behaviors`: el hueco en que se ven un rótulo o una insignia.
- `iron-meta`: encontrar el conjunto por su nombre.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/iron-icon` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `--iron-icon`, un mixin | No está: el elemento se estila desde fuera |
| Un `paper-badge` dentro no se veía | Se ve, y su `paper-tooltip` también |
| Al pedir un icono de un conjunto sin cargar, se quedaba el de antes | Se quita |

## Limitaciones

- Un nombre que no está en su conjunto deja el hueco vacío, sin avisar.
- Un icono añadido a un conjunto ya cargado no aparece solo donde ya se había pedido.
- Con `src`, el color del texto no lo cambia.

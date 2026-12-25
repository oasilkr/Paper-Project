Un conjunto de iconos suyo, escrito en SVG. Se le pone un nombre y `iron-icon` los encuentra como `nombre:icono`.

## Demostración

La flecha del segundo renglón está en un texto de derecha a izquierda.

```html playground rtl-mirroring size
<iron-iconset-svg name="tienda" size="24">
  <svg><defs>
    <g id="flecha" mirror-in-rtl><path d="M3 10h12V5l7 7-7 7v-5H3z"/></g>
  </defs></svg>
</iron-iconset-svg>
<p><iron-icon icon="tienda:flecha"></iron-icon> Siguiente</p>
<p dir="rtl"><iron-icon icon="tienda:flecha"></iron-icon> التالي</p>
```

## Cuándo usarlo

Para los iconos de su marca, o los que faltan en `iron-icons`.

| Si los dibujos | Es mejor |
| --- | --- |
| Están en `iron-icons` | Usarlos de allí |
| Son una sola imagen con todos dentro | `iron-iconset` |
| Son uno solo, con sus colores | `iron-icon` con `src` |
| Los trae un módulo suyo | `defineIconset`, de `iron-icons` |

## Uso básico

```html demo
<iron-iconset-svg name="casa">
  <svg><defs>
    <g id="puerta"><path d="M6 2h12v20H6zM14 11v2h2v-2z" fill-rule="evenodd"/></g>
    <g id="ventana"><path d="M3 3h18v8H3zM3 13h8v8H3zM13 13h8v8h-8z"/></g>
  </defs></svg>
</iron-iconset-svg>

<iron-icon icon="casa:puerta"></iron-icon>
<iron-icon icon="casa:ventana"></iron-icon>

<script type="module">
  import '@peipers/iron-iconset-svg';
  import '@peipers/iron-icon';
</script>
```

```js check
for (const icono of stage.querySelectorAll('iron-icon')) {
  await until(() => icono.shadowRoot.querySelector('svg path'), icono.icon);
}
equal(stage.querySelector('iron-iconset-svg').offsetHeight, 0, 'el conjunto no se ve');
```

## Configuración

| Se escribe | Qué hace |
| --- | --- |
| `name` | El nombre del conjunto. Sin él no se puede usar |
| `size` | El lado del cuadrado en que están dibujados. De serie, 24 |
| `rtl-mirroring` | Refleja los que lleven `mirror-in-rtl` donde el texto va de derecha a izquierda |
| `use-global-rtl-attribute` | Para eso, mira el `dir` de la página y no el del icono |

En cada icono:

| Se escribe | Qué hace |
| --- | --- |
| `id` | Su nombre |
| `viewBox` | El suyo, si está dibujado a otro tamaño |
| `mirror-in-rtl` | Se refleja, si el conjunto lo permite: flechas sí, relojes no |

## Entrada y salida

| Entra | Sale |
| --- | --- |
| Los hijos con `id`, dentro de un `<svg>` | Una copia del que se pida, en el shadow DOM de cada `iron-icon` |

## Ejemplos

### Dibujados a otro tamaño

Con `viewBox` conviven en un conjunto iconos hechos a medidas distintas.

```html demo
<iron-iconset-svg name="marca">
  <svg><defs>
    <g id="monte" viewBox="0 0 100 100"><path d="M50 10 95 90H5z"/></g>
    <g id="sol"><circle cx="12" cy="12" r="9"/></g>
  </defs></svg>
</iron-iconset-svg>

<paper-icon-button icon="marca:monte" alt="Montaña"></paper-icon-button>
<paper-icon-button icon="marca:sol" alt="Playa"></paper-icon-button>
```

```js check
const cuadro = (boton) => boton.shadowRoot.querySelector('iron-icon')?.shadowRoot.querySelector('svg');
const [monte, sol] = stage.querySelectorAll('paper-icon-button');
await until(() => cuadro(monte) && cuadro(sol), 'los dos');
equal(cuadro(monte).getAttribute('viewBox'), '0 0 100 100', 'el suyo');
equal(cuadro(sol).getAttribute('viewBox'), '0 0 24 24', 'el del conjunto');
```

### Enseñarlos todos

```html demo
<iron-iconset-svg id="letras" name="letras">
  <svg><defs>
    <g id="ele"><path d="M6 3h4v14h8v4H6z"/></g>
    <g id="te"><path d="M4 3h16v4h-6v14h-4V7H4z"/></g>
  </defs></svg>
</iron-iconset-svg>
<div id="muestrario"></div>

<script type="module">
  import '@peipers/paper-chip';

  await customElements.whenDefined('iron-iconset-svg');
  for (const nombre of document.getElementById('letras').getIconNames()) {
    const ficha = document.createElement('paper-chip');
    ficha.icon = nombre;
    ficha.textContent = nombre;
    document.getElementById('muestrario').append(ficha);
  }
</script>
```

```js check
await until(() => stage.querySelectorAll('paper-chip').length === 2, 'uno por icono');
```

## Casos límite

- **El conjunto llega después que el icono.** El icono se dibuja al llegar.
- **Se añade un icono más tarde.** Se encuentra al pedirlo.
- **Dos conjuntos con el mismo nombre.** Vale el último.
- **Cambia `name`.** El nombre de antes deja de valer.

## Errores

Un nombre que no existe no da error: `applyIcon` devuelve `null` y no se dibuja nada.

## Complejidad

Cada `iron-icon` lleva su copia del dibujo. Leer el conjunto se hace una vez, la primera que se pide uno.

## Encaja con

- `iron-icon`: como `nombre:icono`. <!-- prueba: se registra, queda oculto e iron-icon lo dibuja -->
- Los iconos que ya estaban en la página esperándolo. <!-- prueba: un icono usado antes de que exista su conjunto -->
- Cualquier otro elemento, con `applyIcon`. <!-- prueba: applyIcon sobre un elemento sin shadow root -->

## Dependencias

- `iron-meta`: registrarse con su nombre, para que `iron-icon` lo encuentre.

## Diferencias con Polymer

Hace lo de `@polymer/iron-iconset-svg` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Pedir los nombres (`getIconNames`) no veía los iconos añadidos después | Los ve |
| Al cambiar `name`, el nombre de antes seguía valiendo | Deja de valer |

## Limitaciones

- Los `id` de sus iconos son de la página: elija nombres que no choquen, o póngalo dentro de un shadow DOM.
- Un degradado o una máscara con `id` dentro de un icono no funcionan: la copia no los encuentra.

La barra de abajo de una aplicación en el teléfono: de tres a cinco destinos, con uno siempre activo.

## Demostración

```html playground horizontal disabled --paper-navigation-bar-height --paper-navigation-bar-background-color --paper-navigation-item-color --paper-navigation-item-selected-color --paper-navigation-item-selected-background --paper-navigation-item-ink
<paper-navigation-bar aria-label="Principal">
  <paper-navigation-item icon="home">Inicio</paper-navigation-item>
  <paper-navigation-item icon="search" badge="2">Buscar</paper-navigation-item>
  <paper-navigation-item icon="settings">Ajustes</paper-navigation-item>
</paper-navigation-bar>
```

## Cuándo usarlo

Para las secciones principales de una aplicación en pantallas pequeñas.

| Si hace falta | Es mejor |
| --- | --- |
| Lo mismo en una pantalla mediana o grande | `paper-navigation-rail` |
| Más de cinco destinos, o con secciones | `paper-navigation-drawer` |
| Vistas dentro de una sección | `paper-tabs` |

## Uso básico

Con `for`, las páginas siguen al destino activo.

```html demo
<iron-pages id="secciones" style="padding: 16px">
  <div>Hola de nuevo</div>
  <div>Sus viajes</div>
  <div>Su cuenta</div>
</iron-pages>
<paper-navigation-bar for="secciones" aria-label="Secciones">
  <paper-navigation-item icon="home">Inicio</paper-navigation-item>
  <paper-navigation-item icon="flight-takeoff">Viajes</paper-navigation-item>
  <paper-navigation-item icon="account-circle">Cuenta</paper-navigation-item>
</paper-navigation-bar>

<script type="module">
  import '@peipers/paper-navigation-bar';
  import '@peipers/iron-pages';
</script>
```

```js check
const paginas = stage.querySelector('iron-pages');
await until(() => paginas.selectedItem?.textContent === 'Hola de nuevo', 'la primera');
stage.querySelectorAll('paper-navigation-item')[1].click();
await until(() => paginas.selectedItem.textContent === 'Sus viajes', 'la segunda');
```

## Ejemplos

### Volver arriba

Pulsar el destino que ya está activo lleva arriba lo que diga `reselect-scroll`.

```html demo
<div id="noticias" tabindex="0" style="height: 96px; overflow: auto">
  <p>Primera noticia</p>
  <p>Segunda noticia</p>
  <p>Tercera noticia</p>
  <p>Cuarta noticia</p>
</div>
<paper-navigation-bar reselect-scroll="noticias" aria-label="Diario">
  <paper-navigation-item icon="view-stream">Noticias</paper-navigation-item>
  <paper-navigation-item icon="bookmark">Guardadas</paper-navigation-item>
  <paper-navigation-item icon="settings">Ajustes</paper-navigation-item>
</paper-navigation-bar>
```

```js check
const zona = stage.querySelector('div');
const [noticias] = stage.querySelectorAll('paper-navigation-item');
await until(() => noticias.selected, 'el activo');
zona.scrollTop = 40;
noticias.click();
await until(() => zona.scrollTop === 0, 'arriba');
```

### Que se esconda al bajar

Con `hide-on-scroll` deja sitio al contenido y vuelve al subir. En una aplicación va con `fixed`, pegada al borde de la ventana.

```html demo
<div style="overflow: hidden">
  <div id="lectura" tabindex="0" style="height: 120px; overflow: auto">
    <p style="height: 400px">Desplace esta zona hacia abajo.</p>
  </div>
  <paper-navigation-bar hide-on-scroll scroll-target="lectura" aria-label="Lectura">
    <paper-navigation-item icon="home">Inicio</paper-navigation-item>
    <paper-navigation-item icon="history">Recientes</paper-navigation-item>
    <paper-navigation-item icon="star">Favoritos</paper-navigation-item>
  </paper-navigation-bar>
</div>
```

```js check
const zona = stage.querySelector('#lectura');
const barra = stage.querySelector('paper-navigation-bar');
await settle(barra);
zona.scrollTop = 200;
await until(() => barra.hasAttribute('scroll-hidden'), 'se esconde');
zona.scrollTop = 0;
await until(() => !barra.hasAttribute('scroll-hidden'), 'vuelve');
```

## Anatomía

```html anatomy
<paper-navigation-bar aria-label="Principal" style="width: 248px">
  <paper-navigation-item icon="home">Inicio</paper-navigation-item>
  <paper-navigation-item icon="search">Buscar</paper-navigation-item>
  <paper-navigation-item icon="settings">Ajustes</paper-navigation-item>
</paper-navigation-bar>
```

1. **Barra** (`:host`, abajo): de 56 px de alto, con una línea arriba.
2. **Destino activo** (`paper-navigation-item`, izquierda): del color principal.
3. **Otro destino** (`paper-navigation-item:last-child`, derecha): se reparten el ancho a partes iguales.

## Estructura interna

```html structure
<div id="container" part="container"><slot></slot></div>
```

## Estilos internos

<!-- css :host -->

## Personalización

El color de los destinos es de `paper-navigation-item`, y se puede poner en la barra.

```html demo
<style>
  .noche {
    --paper-navigation-bar-background-color: #263238;
    --paper-navigation-item-color: #cfd8dc;
    --paper-navigation-item-selected-color: #ffd54f;
    --paper-navigation-item-ink: #ffd54f;
  }
</style>

<paper-navigation-bar class="noche" aria-label="Cine">
  <paper-navigation-item icon="theaters">Cartelera</paper-navigation-item>
  <paper-navigation-item icon="today">Fechas</paper-navigation-item>
  <paper-navigation-item icon="account-circle">Entradas</paper-navigation-item>
</paper-navigation-bar>
```

```js check
const barra = stage.querySelector('paper-navigation-bar');
equal(getComputedStyle(barra).backgroundColor, 'rgb(38, 50, 56)', 'el fondo');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | El primero, activo | `selected` | Navegación, página actual |
| Otro activo | Pulsarlo, Intro, Espacio o `selected` | Cambia el color | `selected-changed`, `iron-select` | Página actual |
| Se pulsa el activo | Pulsarlo otra vez | Vuelve arriba, con `reselect-scroll` | `navigation-reselect` | Nada |
| Escondida | Bajar, con `hide-on-scroll` | Sale por abajo | El atributo `scroll-hidden` | Nada |

## Accesibilidad

- **Papel.** Es `navigation`. Póngale `aria-label`, sobre todo si hay más de una.
- **Al esconderse.** Con el foco dentro no se esconde.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al destino activo |
| Flechas a los lados | Van a otro, sin activarlo |
| Inicio y Fin | Van al primero y al último |
| Intro y Espacio | Lo activan |

## Encaja con

- `iron-pages`: las páginas siguen al destino, y él a ellas. <!-- prueba: for: las páginas siguen al destino y al revés; reselect-scroll y navigation-reselect -->
- `paper-dialog`: elegir un destino no lo cierra. <!-- prueba: paper-navigation-bar en un diálogo: elegir un destino no lo cierra; Escape sí -->
- `paper-item`: dentro de una fila, elegir un destino no la elige. <!-- prueba: paper-navigation-bar en una fila: elegir un destino no elige la fila; las flechas son de la barra -->
- Unas páginas que llegan después, o se cambian por otras con el mismo `id`: las encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-navigation-bar, for -->

## Dependencias

- `iron-behaviors`: encontrar lo que se desplaza por su `id`.
- `paper-navigation-item`: los destinos, y lo que comparte con el riel y el cajón.
- `paper-styles`: la letra.

## Limitaciones

- De tres a cinco destinos. Con otra cantidad funciona, pero avisa en la consola.
- Con `fixed` tapa el final de la página: déjele sitio con un margen.

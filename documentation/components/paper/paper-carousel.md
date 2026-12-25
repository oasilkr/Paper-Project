Una fila de elementos que se recorre deslizando. El primero es el elegido, y los del final se encogen para avisar de que hay más.

## Demostración

```html playground layout=hero|hero-center|uncontained item-width small-width gap snap no-wheel --paper-carousel-height --paper-carousel-item-radius --paper-carousel-edge-space
<paper-carousel aria-label="Lugares">
  <paper-card image="../../../../elements/demo-assets/harbor.svg" alt="Un puerto">
    <div class="card-content">Puerto</div>
  </paper-card>
  <paper-card image="../../../../elements/demo-assets/house.svg" alt="Una casa">
    <div class="card-content">Casa</div>
  </paper-card>
  <paper-card image="../../../../elements/demo-assets/coffee.svg" alt="Un café">
    <div class="card-content">Café</div>
  </paper-card>
  <paper-card image="../../../../elements/demo-assets/donut.svg" alt="Una rosquilla">
    <div class="card-content">Postre</div>
  </paper-card>
  <paper-card image="../../../../elements/demo-assets/harbor.svg" alt="Otro puerto">
    <div class="card-content">Bahía</div>
  </paper-card>
</paper-carousel>
```

## Cuándo usarlo

Para enseñar varias cosas parecidas en poco sitio, sobre todo si se reconocen por la imagen: fotos, discos, lugares.

| Si hace falta | Es mejor |
| --- | --- |
| Ver una tarjeta cada vez, una encima de otra | `paper-card-stack` |
| Ir de una sección a otra | `paper-tabs` con `iron-pages` |
| Comparar o buscar entre muchas | Una lista, o `paper-table` |

Lo que no está a la vista se encuentra menos. No deje ahí nada que haga falta para seguir.

## Uso básico

Cada hijo es un elemento, del alto del carrusel.

```html demo
<paper-carousel item-width="140" aria-label="Meses">
  <paper-card><div class="card-content">Enero</div></paper-card>
  <paper-card><div class="card-content">Febrero</div></paper-card>
  <paper-card><div class="card-content">Marzo</div></paper-card>
  <paper-card><div class="card-content">Abril</div></paper-card>
</paper-carousel>

<script type="module">
  import '@peipers/paper-carousel';
  import '@peipers/paper-card';
</script>
```

```js check
const meses = stage.querySelector('paper-carousel');
await settle(meses);
equal(meses.selected, 0, 'el primero');
key(meses, 'keydown', 'ArrowRight');
await until(() => meses.selected === 1, 'el siguiente');
```

## Ejemplos

### Con sus puntos

`paper-page-indicator` lo sigue y lo mueve, solo con `for`.

```html demo
<paper-carousel id="platos" layout="hero" aria-label="Platos"
  style="--paper-carousel-height: 160px">
  <paper-card><div class="card-content">Sopa de mariscos</div></paper-card>
  <paper-card><div class="card-content">Arroz con pollo</div></paper-card>
  <paper-card><div class="card-content">Flan de coco</div></paper-card>
</paper-carousel>
<paper-page-indicator for="platos" aria-label="Platos"></paper-page-indicator>
```

```js check
const platos = stage.querySelector('paper-carousel');
const puntos = stage.querySelector('paper-page-indicator');
await until(() => puntos.shadowRoot.querySelectorAll('[role=tab]').length === 3, 'tres puntos');
puntos.shadowRoot.querySelectorAll('[role=tab]')[2].click();
await until(() => platos.selected === 2, 'el tercero');
```

### Cada uno con su ancho

Con `uncontained` no cambian de tamaño. `snap` hace que se pare siempre al principio de uno.

```html demo
<paper-carousel layout="uncontained" snap aria-label="Notas"
  style="--paper-carousel-height: 120px">
  <paper-card style="width: 120px"><div class="card-content">Pan</div></paper-card>
  <paper-card style="width: 240px">
    <div class="card-content">Llamar al taller el lunes</div>
  </paper-card>
  <paper-card style="width: 160px"><div class="card-content">Regar</div></paper-card>
  <paper-card style="width: 240px">
    <div class="card-content">Libros por devolver</div>
  </paper-card>
</paper-carousel>
```

```js check
const notas = stage.querySelector('paper-carousel');
await settle(notas);
equal(notas.items.map((nota) => nota.offsetWidth).join(), '120,240,160,240', 'los suyos');
```

### De uno en uno, en vertical

`full-screen` mide lo que su caja, y enseña un elemento cada vez.

```html demo
<div style="height: 180px">
  <paper-carousel layout="full-screen" aria-label="Avisos">
    <paper-card><div class="card-content">El lunes no hay clase</div></paper-card>
    <paper-card><div class="card-content">Traiga una libreta</div></paper-card>
  </paper-carousel>
</div>
```

```js check
const avisos = stage.querySelector('paper-carousel');
await settle(avisos);
equal(avisos.items[0].offsetHeight, 180, 'todo el alto');
key(avisos, 'keydown', 'ArrowDown');
await until(() => avisos.selected === 1, 'con la flecha de abajo');
```

## Anatomía

```html anatomy
<paper-carousel item-width="100" aria-label="Días"
  style="width: 250px; --paper-carousel-height: 140px">
  <paper-card id="grande"><div class="card-content">Lunes</div></paper-card>
  <paper-card id="mediano"><div class="card-content">Martes</div></paper-card>
  <paper-card id="pequeno"></paper-card>
  <paper-card></paper-card>
</paper-carousel>
```

1. **Grande** (`#grande`, izquierda): el elegido, y los que quepan con el ancho de `item-width`.
2. **Mediano** (`#mediano`, abajo): se queda con lo que sobra.
3. **Pequeño** (`#pequeno`, derecha): mide `small-width`, y avisa de que hay más.

La zona que se desliza es la parte `scroller`. Sobresale un poco por los cuatro lados para que las sombras se vean enteras.

## Estructura interna

```html structure
<div id="scroller" part="scroller">
  <div id="sizer">
    <div id="stage"><slot></slot></div>
    <!-- uno por elemento: donde se para -->
    <span class="snap"></span>
    <!-- uno por elemento: donde se para -->
    <span class="snap"></span>
    <!-- uno por elemento: donde se para -->
    <span class="snap"></span>
    <!-- uno por elemento: donde se para -->
    <span class="snap"></span>
    <!-- uno por elemento: donde se para -->
    <span class="snap"></span>
  </div>
</div>
```

Con `uncontained` y `full-screen`, el `slot` va directo en `scroller`.

## Estilos internos

<!-- css #scroller -->

## Personalización

```html demo
<style>
  .discos {
    --paper-carousel-height: 120px;
    --paper-carousel-item-radius: 2px;
  }
</style>

<paper-carousel class="discos" item-width="120" gap="16" aria-label="Discos">
  <paper-card><div class="card-content">Boleros</div></paper-card>
  <paper-card><div class="card-content">Cumbias</div></paper-card>
  <paper-card><div class="card-content">Sones</div></paper-card>
  <paper-card><div class="card-content">Tangos</div></paper-card>
</paper-carousel>
```

```js check
const discos = stage.querySelector('paper-carousel');
await settle(discos);
equal(discos.offsetHeight, 120, 'el alto');
equal(getComputedStyle(discos.items[0]).borderTopLeftRadius, '2px', 'las esquinas');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Elemento elegido | Deslizar, un clic, la rueda, las flechas o `selected` | Pasa al principio | `selected`, `selectedItem`; `selected-changed` | Su sitio, como «2 de 6» |
| Con el foco | El tabulador | Un contorno alrededor | — | El nombre del carrusel |

## Accesibilidad

- **Papel.** Es una región que se presenta como «carrusel». Necesita `aria-label`.
- **Elementos.** Cada uno es un grupo que dice su sitio. Un enlace, un botón, una imagen o lo que ya traiga `role` siguen siendo lo que son.
- **Idioma.** Los textos salen en el de `locale` o, si no, en el de la página. `labels` los cambia.
- **Movimiento.** Si la persona pide menos movimiento, cambia de golpe.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Entra en el carrusel, y después en los controles de cada elemento |
| Flechas izquierda y derecha | Van al anterior y al siguiente |
| Flechas arriba y abajo | Lo mismo, con `full-screen` |
| Inicio y Fin | Van al primero y al último |

## Encaja con

- `paper-page-indicator`: lo sigue en las dos direcciones. <!-- prueba: paper-page-indicator for= lo sigue en las dos direcciones; accesibilidad -->
- `paper-card`: su sombra se ve entera. <!-- prueba: la zona que recorta sobresale para la sombra: el elemento mide el 100% y nada recorta su borde -->
- `paper-listbox`: dentro de una fila, recorrerlo no la elige. <!-- prueba: paper-carousel en una fila: elegir un elemento no elige la fila; las flechas son del carrusel -->

## Dependencias

- `iron-behaviors`: la rueda del ratón, el idioma y dejar aparte los rótulos y las insignias.
- `iron-selector`: elegir un elemento y saber cuál es.
- `paper-styles`: la letra.

## Limitaciones

- No avanza solo.
- Al pasar del último no vuelve al primero.
- Con varios tamaños, un elemento se estrecha mientras se desliza: use imágenes que se puedan recortar y textos cortos.

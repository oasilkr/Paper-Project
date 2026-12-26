Animaciones para cambiar de una página a otra: fundidos, deslizamientos y ondas. Basta un atributo; también se pueden montar a mano.

## Demostración

Cambie de pestaña con cada efecto.

```html playground animation=fade|scale|slide-down|slide-up|slide-left|slide-right|none entry-animation exit-animation
<paper-tabs selected="0" for="vistas" style="width: 260px">
  <paper-tab>Datos</paper-tab>
  <paper-tab>Fotos</paper-tab>
</paper-tabs>
<neon-animated-pages id="vistas" selected="0" animation="slide-left" style="width: 260px">
  <paper-card heading="Datos">
    <div class="card-content">Mesa de roble, 120 × 80 cm.</div>
  </paper-card>
  <paper-card heading="Fotos">
    <div class="card-content">Dos, tomadas en el almacén.</div>
  </paper-card>
</neon-animated-pages>
```

## Cuándo usarlo

Cuando el movimiento ayuda a entender el cambio: qué entra, por dónde, y de dónde salió.

| Si | Es mejor |
| --- | --- |
| Las páginas cambian sin movimiento | `iron-pages` |
| Se pasan con el dedo | `paper-carousel` |
| Se abre un desplegable o un menú | Su atributo `animation`: ya usan estas |
| Se abre y se cierra un trozo de la página | `iron-collapse` |

## Uso básico

```html demo
<paper-tabs selected="0" for="paradas">
  <paper-tab>Ida</paper-tab>
  <paper-tab>Vuelta</paper-tab>
</paper-tabs>
<neon-animated-pages id="paradas" selected="0" animation="slide-left">
  <p>Sale a las 8:15.</p>
  <p>Sale a las 19:40.</p>
</neon-animated-pages>

<script type="module">
  import '@peipers/neon-animation/neon-animated-pages.js';
  import '@peipers/paper-tabs';
</script>
```

```js check
const paginas = stage.querySelector('neon-animated-pages');
const termina = count(paginas, 'neon-animation-finish');
stage.querySelectorAll('paper-tab')[1].click();
await until(() => termina() === 1, 'la animación');
equal([...paginas.children].map((una) => una.checkVisibility({ visibilityProperty: true })).join(), 'false,true', 'la segunda');
```

`@peipers/neon-animation` trae todas las animaciones. `neon-animated-pages.js`, solo las de `animation`.

## Ejemplos

### Cada página con la suya

Dentro de `neon-animated-pages`, una `neon-animatable` dice cómo entra y cómo sale.

```html demo
<neon-animated-pages id="turnos" selected="0">
  <neon-animatable
    entry-animation="fade-in-animation"
    exit-animation="slide-up-animation"
  >
    <p>Turno 41</p>
  </neon-animatable>
  <neon-animatable
    entry-animation="scale-up-animation"
    exit-animation="fade-out-animation"
  >
    <p>Turno 42</p>
  </neon-animatable>
</neon-animated-pages>
<paper-button id="otro-turno" raised>Cambiar</paper-button>

<script type="module">
  import '@peipers/neon-animation';
  import '@peipers/paper-button';

  document.getElementById('otro-turno').addEventListener('click', () => {
    document.getElementById('turnos').selectNext();
  });
</script>
```

```js check
const paginas = stage.querySelector('neon-animated-pages');
const termina = count(paginas, 'neon-animation-finish');
stage.querySelector('paper-button').click();
await until(() => termina() === 1, 'la animación');
equal(String(paginas.selected), '1', 'la segunda');
```

### Una imagen que viaja de una página a la otra

Las dos páginas llaman igual a lo que comparten, en `sharedElements`. `hero-animation` lo lleva de un sitio al otro.

```html demo
<neon-animated-pages id="casa" selected="0">
  <neon-animatable class="puerto">
    <img src="../../../../elements/demo-assets/harbor.svg" alt="El puerto" width="80">
  </neon-animatable>
  <neon-animatable class="puerto">
    <img src="../../../../elements/demo-assets/harbor.svg" alt="El puerto" width="200">
  </neon-animatable>
</neon-animated-pages>
<paper-button id="amplia" raised>Ampliar o reducir</paper-button>

<script type="module">
  import '@peipers/neon-animation';
  import '@peipers/paper-button';

  const casa = document.getElementById('casa');
  const [chica, grande] = casa.querySelectorAll('.puerto');
  const une = (pagina, otra) => {
    pagina.sharedElements = { foto: pagina.querySelector('img') };
    const viaje = { name: 'hero-animation', id: 'foto', toPage: pagina, fromPage: otra };
    pagina.animationConfig = { entry: [viaje] };
  };
  une(chica, grande);
  une(grande, chica);
  document.getElementById('amplia').addEventListener('click', () => casa.selectNext());
</script>
```

```js check
const paginas = stage.querySelector('neon-animated-pages');
const termina = count(paginas, 'neon-animation-finish');
stage.querySelector('paper-button').click();
await until(() => paginas.querySelectorAll('img')[1].getAnimations().length === 1, 'viaja');
await until(() => termina() === 1, 'llega');
equal(String(paginas.selected), '1', 'la grande');
```

### Una detrás de otra

`NeonAnimationRunner` pone en marcha animaciones donde haga falta, sin páginas. Al terminar avisa a quien se le diga.

```html demo
<div id="fichas">
  <paper-chip>Roble</paper-chip>
  <paper-chip>Pino</paper-chip>
  <paper-chip>Haya</paper-chip>
</div>
<paper-button id="entran" raised>Repetir</paper-button>

<script type="module">
  import '@peipers/neon-animation';
  import {
    NeonAnimationRunner,
  } from '@peipers/neon-animation/neon-animation-runner-behavior.js';
  import '@peipers/paper-button';
  import '@peipers/paper-chip';

  const fichas = document.getElementById('fichas');
  const marcha = new NeonAnimationRunner(fichas);
  document.getElementById('entran').addEventListener('click', () => {
    marcha.play('entrada', [{
      name: 'cascaded-animation',
      animation: 'scale-up-animation',
      nodes: [...fichas.children],
      nodeDelay: 100,
    }]);
  });
</script>
```

```js check
const fichas = stage.querySelector('#fichas');
const termina = count(fichas, 'neon-animation-finish');
stage.querySelector('paper-button').click();
const esperas = [...fichas.children].map((una) => una.getAnimations()[0].effect.getTiming().delay);
equal(esperas.join(), '100,200,300', 'cada una espera más');
await until(() => termina() === 1, 'y terminan');
```

## Animación

### Los efectos de `animation`

| Valor | La que entra | La que sale |
| --- | --- | --- |
| `fade` | Aparece | Se desvanece |
| `scale` | Crece desde el centro | Se desvanece |
| `slide-left` | Llega por la derecha | Se va por la izquierda |
| `slide-right` | Llega por la izquierda | Se va por la derecha |
| `slide-up` | Llega por abajo | Se va por arriba |
| `slide-down` | Llega por arriba | Se va por abajo |
| `none` | De golpe | De golpe |

### Cada animación, por su etiqueta

Son elementos que no se ven. Cada uno devuelve los fotogramas de un nodo.

| Etiqueta | De | A |
| --- | --- | --- |
| `fade-in-animation` | Transparente | Opaco |
| `fade-out-animation` | Opaco | Transparente |
| `scale-up-animation` | Tamaño cero | El suyo. Con `axis`, solo a lo ancho (`x`) o a lo alto (`y`) |
| `scale-down-animation` | El suyo | Tamaño cero. También con `axis` |
| `slide-from-left-animation`, `slide-from-right-animation`, `slide-from-top-animation`, `slide-from-bottom-animation` | Fuera, por ese lado | Su sitio |
| `slide-left-animation`, `slide-right-animation`, `slide-up-animation`, `slide-down-animation` | Su sitio | Fuera, por ese lado |
| `transform-animation` | `transformFrom` | `transformTo` |
| `opaque-animation` | Opaco | Opaco: lo mantiene a la vista mientras duran las demás |
| `hero-animation` | El sitio y el tamaño del elemento de la otra página | Los suyos |
| `ripple-animation` | Un punto, en el elemento de la otra página o en `gesture` | Un círculo que lo cubre todo |
| `reverse-ripple-animation` | El círculo | El punto |
| `cascaded-animation` | Lo que diga `animation`, en cada nodo de `nodes` | Uno cada `nodeDelay` milisegundos (50) |

### Duración, espera y curva

500 ms, sin espera y con la curva `cubic-bezier(0.4, 0, 0.2, 1)`. Se cambian con `timing`, que admite `duration`, `delay`, `easing` y lo demás de Web Animations.

### De principio a fin

1. Al cambiar `selected` sale `iron-select`, y las dos páginas quedan a la vista, sin poder pulsarse.
2. Un fotograma después empiezan a la vez la entrada y la salida.
3. Cuando acaban las dos sale `neon-animation-finish`. La página anterior se oculta, y `iron-resize` avisa a los componentes de la nueva.

Si se cambia otra vez a medias, lo que estaba en marcha se corta y empieza lo nuevo: `neon-animation-finish` sale una vez, al final.

### Menos movimiento

Si el sistema pide menos movimiento, solo quedan los fundidos: lo que se desliza o crece va de golpe. No hay que hacer nada.

## Personalización

`animation` no tiene velocidad propia. Para cambiarla, cada página lleva su `animationConfig`:

```html demo
<neon-animated-pages id="avisos-lentos" selected="0">
  <neon-animatable><p>Preparando el pedido</p></neon-animatable>
  <neon-animatable><p>Pedido en camino</p></neon-animatable>
</neon-animated-pages>
<paper-button id="cambia-aviso" raised>Siguiente</paper-button>

<script type="module">
  import '@peipers/neon-animation';
  import '@peipers/paper-button';

  const avisos = document.getElementById('avisos-lentos');
  for (const pagina of avisos.children) {
    const timing = { duration: 900, easing: 'ease-out' };
    pagina.animationConfig = {
      entry: [{ name: 'fade-in-animation', node: pagina, timing }],
      exit: [{ name: 'fade-out-animation', node: pagina, timing }],
    };
  }
  document.getElementById('cambia-aviso').addEventListener('click', () => {
    avisos.selectNext();
  });
</script>
```

```js check
const paginas = stage.querySelector('neon-animated-pages');
const termina = count(paginas, 'neon-animation-finish');
const segunda = paginas.children[1];
stage.querySelector('paper-button').click();
await until(() => segunda.getAnimations().length > 0, 'empieza');
equal(segunda.getAnimations()[0].effect.getTiming().duration, 900, 'más lenta');
await until(() => termina() === 1, 'y acaba');
```

Una animación propia es una clase que extiende `NeonAnimationElement`, con un `configure()` que devuelve un `KeyframeEffect`. Se usa por su etiqueta, como las demás.

## Accesibilidad

- **Papel.** Ninguno propio. Con `paper-tabs` y `for`, las páginas quedan enlazadas con sus pestañas.
- **Teclado y lector de pantalla.** A las páginas ocultas no se llega.
- **Foco.** Si estaba en la página que se va, no pasa solo a la nueva. Llévelo usted cuando salga `neon-animation-finish`.
- **Movimiento.** Respeta la preferencia del sistema.

## Encaja con

- `paper-radio-group` y `paper-swatch-picker` dentro de una página: elegir en ellos no cambia de página. <!-- prueba: en unas páginas, los botones de opción no cambian de página -->
- Un `paper-tooltip` entre las páginas no cuenta como página. <!-- prueba: un rótulo hermano se ve también en barra, sufijo, disparador, filas, pestañas y páginas -->

## Dependencias

- `iron-behaviors`: saber qué no es una página, y si se pide menos movimiento.
- `iron-resizable-behavior`: avisar a la página nueva de que se mida.
- `iron-selector`: elegir la página.

## Diferencias con Polymer

Hace lo de `@polymer/neon-animation` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Hacían falta `entry-animation` y `exit-animation`, e importar cada animación | Basta `animation="slide-left"` |
| Sin un alto puesto, las páginas medían 0 | Miden lo que la más alta |
| No miraba si se pide menos movimiento | Deja solo los fundidos |
| `Polymer.NeonAnimatableBehavior` se añadía a una lista | Se extiende `NeonAnimatableElement` |
| Necesitaba `web-animations-js` | Usa lo que ya trae el navegador |

## Limitaciones

- Todas las páginas ocupan el alto de la mayor, aunque se vea otra.
- `hero-animation` estira la imagen mientras viaja si las dos no tienen la misma proporción.
- Con `ripple-animation`, el elemento es un círculo mientras dura.

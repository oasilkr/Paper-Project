El esqueleto de una aplicación: un cajón a un lado, una cabecera que se encoge al bajar y el contenido debajo. Seis piezas que calzan solo con marcado.

## Demostración

La cabecera. Desplace la caja y mire qué hace con cada opción.

```html playground condenses fixed reveals disabled effects threshold --app-header-shadow --app-toolbar-font-size
<div id="caja" class="caja" tabindex="0" role="region" aria-label="Notas">
  <app-header class="cabecera" scroll-target="caja" condenses fixed effects="waterfall">
    <app-toolbar>
      <paper-icon-button icon="menu" aria-label="Menú"></paper-icon-button>
      <div main-title>Notas</div>
    </app-toolbar>
    <app-toolbar>Doce, tres sin leer</app-toolbar>
  </app-header>
  <div class="hoja">
    Baje: queda solo la primera barra. Arriba del todo vuelve la segunda.
  </div>
</div>

<style>
  .caja { height: 280px; overflow: auto; }
  .cabecera { position: sticky; top: 0; z-index: 1; background: #3f51b5; color: #fff; }
  .hoja { height: 700px; padding: 16px; }
</style>
```

El cajón. Ábralo con el botón; se cierra en la parte oscura o con Escape.

```html playground opened persistent align=right|start|end swipe-open disable-swipe transition-duration --app-drawer-width --app-drawer-content-padding --app-drawer-scrim-background
<div class="marco">
  <app-drawer id="cajon-suelto" class="corto" aria-label="Secciones">
    <paper-button>Inicio</paper-button>
  </app-drawer>
  <paper-button drawer-toggle="cajon-suelto" raised>Abrir</paper-button>
</div>

<style>
  .marco {
    position: relative;
    overflow: hidden;
    height: 280px;
    transform: translateZ(0);
  }
  .corto { --app-drawer-width: 180px; }
</style>
```

`transform` en el marco lo encierra ahí. En una aplicación no se pone, y el cajón ocupa toda la ventana.

## Cuándo usarlo

| Pieza | Para |
| --- | --- |
| `app-drawer-layout` | Un cajón junto al contenido: fijo si hay sitio, escondido si no |
| `app-drawer` | El cajón. También suelto, a cualquier lado |
| `app-header-layout` | Una cabecera con el contenido debajo, a la distancia justa |
| `app-header` | La cabecera, que se queda, se esconde o se encoge |
| `app-toolbar` | Una fila de la cabecera, con título y botones |
| `app-box` | Un bloque con un fondo que se mueve al desplazar |
| `app-grid` | Una clase: columnas iguales |

| Si hace falta | Es mejor |
| --- | --- |
| Una barra con acciones que pasan a un menú | `paper-app-bar` |
| Un menú de secciones ya hecho | `paper-navigation-drawer` |
| Detalles al lado de lo elegido | `paper-side-sheet` |

## Uso básico

```html demo
<div class="ventana">
  <app-drawer-layout id="armazon" fullbleed>
    <app-drawer slot="drawer" aria-label="Menú">
      <app-toolbar>Taller</app-toolbar>
      <paper-listbox selected="0" aria-label="Secciones">
        <paper-item>Pedidos</paper-item>
        <paper-item>Clientes</paper-item>
      </paper-listbox>
    </app-drawer>
    <app-header-layout fullbleed has-scrolling-region>
      <app-header slot="header" fixed class="azul">
        <app-toolbar>
          <paper-icon-button icon="menu" aria-label="Menú" drawer-toggle>
          </paper-icon-button>
          <div main-title>Pedidos</div>
        </app-toolbar>
      </app-header>
      <p class="aire">No hay pedidos pendientes.</p>
    </app-header-layout>
  </app-drawer-layout>
</div>

<style>
  .ventana {
    position: relative;
    overflow: hidden;
    height: 300px;
    transform: translateZ(0);
  }
  .azul { background: #3f51b5; color: #fff; }
  .aire { margin: 0; padding: 16px; }
</style>

<script type="module">
  import '@peipers/app-layout';
  import '@peipers/iron-icons';
  import '@peipers/paper-icon-button';
  import '@peipers/paper-item';
  import '@peipers/paper-listbox';
</script>
```

```js check
const armazon = stage.querySelector('app-drawer-layout');
const cajon = stage.querySelector('app-drawer');
const boton = stage.querySelector('[drawer-toggle]');
await until(() => cajon.persistent, 'con sitio, fijo');
equal(boton.checkVisibility(), false, 'y sin botón');
armazon.forceNarrow = true;
await until(() => !cajon.opened, 'sin sitio, escondido');
boton.click();
await until(() => cajon.opened, 'y el botón lo abre');
armazon.forceNarrow = false;
await until(() => cajon.persistent, 'como estaba');
```

El marco `ventana` es solo para que quepa en esta página. En la suya, `app-drawer-layout` va directo en `<body>`.

## Ejemplos

### Una cabecera que se encoge

Con `condenses fixed` queda solo la primera barra, o la que lleve `sticky`. `effects` dice qué pasa mientras.

| Atributos | Al bajar | Al subir |
| --- | --- | --- |
| Ninguno | Se va con el contenido | Vuelve arriba del todo |
| `fixed` | No se mueve | No se mueve |
| `condenses` | Se encoge y luego se va | Vuelve arriba del todo |
| `condenses fixed` | Se encoge y se queda | Crece arriba del todo |
| `reveals`, con o sin `condenses` | Se va | Vuelve enseguida |

```html demo
<div class="ventana">
  <app-header-layout has-scrolling-region>
    <app-header id="receta" slot="header" condenses fixed class="fundida"
      effects="waterfall resize-title blend-background">
      <app-toolbar>
        <div condensed-title class="pequeno">Pan de centeno</div>
      </app-toolbar>
      <app-toolbar></app-toolbar>
      <app-toolbar><div main-title class="grande">Pan de centeno</div></app-toolbar>
    </app-header>
    <div class="larga">Harina, agua, sal y masa madre. Baje para ver la cabecera.</div>
  </app-header-layout>
</div>

<style>
  .fundida { color: #fff; }
  .fundida::part(background-front-layer) { background: #00695c; }
  .fundida::part(background-rear-layer) { background: #263238; }
  .grande { font-size: 32px; }
  .pequeno { font-size: 20px; }
  .larga { height: 900px; padding: 16px; }
</style>

<script type="module">
  import '@peipers/app-layout';
</script>
```

```js check
const cabecera = stage.querySelector('app-header');
const caja = stage.querySelector('app-header-layout');
await until(() => cabecera.willCondense(), 'medida');
const contenido = caja.shadowRoot.querySelector('#contentContainer');
contenido.scrollTop = 300;
await until(() => cabecera.getScrollState().progress === 1, 'encogida');
equal(cabecera.shadow, true, 'con su sombra');
contenido.scrollTop = 0;
await until(() => cabecera.getScrollState().progress === 0, 'y entera');
```

| Efecto | Qué hace |
| --- | --- |
| `waterfall` | Sombra bajo la cabecera cuando hay contenido debajo |
| `resize-title` | El título `main-title` se encoge hasta ser el `condensed-title` |
| `resize-snapped-title` | Cambia uno por otro de golpe |
| `blend-background` | Funde un fondo en el otro, poco a poco |
| `fade-background` | Lo mismo, al acabar de encogerse |
| `parallax-background` | El fondo se mueve más despacio que el contenido |
| `material` | `waterfall`, `resize-title`, `blend-background` y `parallax-background` |

### Un cajón que se cierra al elegir

`drawer-toggle="id"` lo abre desde cualquier botón de la página.

```html demo
<div class="ventana">
  <app-drawer id="filtros" align="right" close-on-activate aria-label="Orden">
    <paper-listbox selected="0" aria-label="Orden">
      <paper-item>Más nuevos</paper-item>
      <paper-item>Más baratos</paper-item>
    </paper-listbox>
  </app-drawer>
  <paper-button drawer-toggle="filtros" raised>Ordenar</paper-button>
</div>

<script type="module">
  import '@peipers/app-layout/app-drawer.js';
  import '@peipers/paper-button';
  import '@peipers/paper-item';
  import '@peipers/paper-listbox';
</script>
```

```js check
const cajon = stage.querySelector('app-drawer');
const boton = stage.querySelector('paper-button');
const mueve = count(cajon, 'app-drawer-transitioned');
await settle(cajon);
await wait(300);
const antes = mueve();
boton.focus();
boton.click();
await until(() => mueve() === antes + 1, 'abierto');
stage.querySelectorAll('paper-item')[1].click();
await until(() => mueve() === antes + 2, 'cerrado');
equal(cajon.opened, false, 'al elegir');
await until(() => boton.matches(':focus-within'), 'y el foco, en el botón');
```

### Un fondo que se mueve

`app-box` admite los mismos efectos que la cabecera.

```html demo
<div id="paseo" class="paseo" tabindex="0" role="region" aria-label="Paseo">
  <p class="aire">Baje.</p>
  <app-box class="puerto" effects="parallax-background" scroll-target="paseo">
    <div class="rotulo">El puerto</div>
  </app-box>
  <p class="aire resto">Sale a las 8:15.</p>
</div>

<style>
  .paseo { height: 280px; overflow: auto; position: relative; }
  .puerto { height: 180px; color: #fff; }
  .puerto::part(background-front-layer) {
    height: 280px;
    background: linear-gradient(#0d47a1, #880e4f);
  }
  .rotulo { padding: 24px; font-size: 24px; }
  .resto { height: 500px; }
</style>

<script type="module">
  import '@peipers/app-layout';
</script>
```

```js check
const caja = stage.querySelector('app-box');
const fondo = caja.shadowRoot.querySelector('#backgroundFrontLayer');
await until(() => fondo.style.transform, 'colocado');
const antes = fondo.style.transform;
stage.querySelector('.paseo').scrollTop = 150;
await until(() => fondo.style.transform !== antes, 'se mueve');
stage.querySelector('.paseo').scrollTop = 0;
```

### Columnas iguales

`app-grid` es una clase. Una pieza con `expandible` ocupa más de una columna.

```html demo
<div class="app-grid tres">
  <paper-card expandible><div class="card-content">Oferta de la semana</div></paper-card>
  <paper-card><div class="card-content">Roble</div></paper-card>
  <paper-card><div class="card-content">Pino</div></paper-card>
  <paper-card><div class="card-content">Haya</div></paper-card>
  <paper-card><div class="card-content">Nogal</div></paper-card>
</div>

<style>
  .tres {
    --app-grid-columns: 3;
    --app-grid-gutter: 12px;
    --app-grid-expandible-item-columns: 2;
  }
</style>

<script type="module">
  import '@peipers/app-layout/app-grid-style.js';
  import '@peipers/paper-card';
</script>
```

```js check
const [doble, una] = stage.querySelectorAll('paper-card');
await until(() => una.offsetWidth > 0, 'dibujadas');
equal(Math.abs(doble.offsetWidth - una.offsetWidth * 2 - 12) < 2, true, 'el doble y el hueco');
```

## Anatomía

```html anatomy
<app-header style="width: 240px; background: #3f51b5; color: #fff">
  <app-toolbar>
    <paper-icon-button icon="menu" aria-label="Menú"></paper-icon-button>
    <div main-title>Notas</div>
  </app-toolbar>
  <app-toolbar>Doce</app-toolbar>
</app-header>
```

1. **Cabecera** (`:host`, izquierda): tan alta como sus barras. No trae color.
2. **Barra** (`app-toolbar`, derecha): de 64 px, con 16 px a los lados.
3. **Título** (`[main-title]`, arriba): de 20 px. Ocupa el sitio libre.
4. **Segunda barra** (`app-toolbar:last-child`, abajo): la que se va al encogerse.

## Estructura interna

```html structure app-drawer-layout
<slot id="drawerSlot" name="drawer"></slot>
<div id="contentContainer"><slot></slot></div>
<iron-media-query></iron-media-query>
```

```html structure app-drawer
<div id="scrim" part="scrim"></div>
<div id="contentContainer" part="content-container"><slot></slot></div>
```

```html structure app-header-layout
<div id="wrapper" class="…">
  <slot id="headerSlot" name="header"></slot>
  <div id="contentContainer" part="content"><slot></slot></div>
</div>
```

```html structure app-header
<div id="contentContainer"><slot id="slot"></slot></div>
```

Con un efecto de fondo, la cabecera añade delante `#background`, con sus dos capas.

```html structure app-toolbar
<slot></slot>
```

```html structure app-box
<div id="background" part="background">
  <div id="backgroundFrontLayer" part="background-front-layer">
    <slot name="background"></slot>
  </div>
</div>
<div id="contentContainer"><slot></slot></div>
```

## Estilos internos

El cajón está fuera de la ventana hasta que se abre:

<!-- css app-drawer #contentContainer -->

Con sitio, el contenido se aparta lo que mide:

<!-- css app-drawer-layout #contentContainer[drawer-position='left'] -->

La sombra de la cabecera va debajo de ella, y solo cambia de opacidad:

<!-- css app-header :host::before -->

## Personalización

Los colores se ponen con CSS corriente: `background` y `color` en la cabecera, en una barra o en una caja. Al cajón, por su parte.

```html demo
<div class="ventana">
  <app-drawer id="nocturno" class="nocturno" aria-label="Cuenta">
    <paper-button>Cerrar sesión</paper-button>
  </app-drawer>
  <paper-button drawer-toggle="nocturno" raised>Cuenta</paper-button>
</div>

<style>
  .nocturno {
    --app-drawer-width: 200px;
    --app-drawer-scrim-background: rgba(38, 50, 56, 0.7);
  }
  .nocturno::part(content-container) { background: #263238; color: #fff; }
</style>
```

```js check
const dentro = stage.querySelector('app-drawer').shadowRoot;
const caja = getComputedStyle(dentro.querySelector('#contentContainer'));
equal(caja.backgroundColor, 'rgb(38, 50, 56)', 'el fondo');
equal(caja.width, '200px', 'el ancho');
```

Los 120 px de relleno del cajón, arriba y abajo, tapan el hueco de los móviles que esconden su barra. Si cambia `--app-drawer-content-padding`, cuente con ellos.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cajón cerrado | La capa, Escape, arrastrarlo o `close()` | Está fuera de la ventana | `opened`, `opened-changed`, `app-drawer-transitioned` | Nada |
| Cajón abierto | `drawer-toggle`, `open()` o arrastrar desde el borde | Entra sobre una capa oscura | Los mismos | Su nombre, si lo lleva |
| Cajón fijo | Que haya sitio, o `persistent` | A un lado, sin capa | `persistent` | Lo mismo |
| Con poco sitio | La ventana mide hasta `responsive-width` | El cajón se esconde y sale su botón | `narrow`, `narrow-changed` | Nada |
| Cabecera encogida | Bajar, con `condenses fixed` | Queda una barra | `getScrollState()` | Nada |
| Pasado el límite | Bajar más de `threshold` | Lo que usted diga | `thresholdTriggered`, `threshold-triggered-changed` | Nada |

## Accesibilidad

- **Papel.** El cajón es una región si tiene nombre: póngale `aria-label`. La cabecera no lleva papel; añada `role="banner"` si es la de la página.
- **Teclado.** Escape cierra el cajón, y el tabulador no sale de él mientras está abierto. A un cajón cerrado no se llega.
- **Foco.** Al abrirlo va a lo primero de dentro; al cerrarlo vuelve a donde estaba.
- **Desplazar.** Con `has-scrolling-region`, si dentro no hay nada que enfocar, el tabulador llega al contenido y las flechas lo mueven.
- **Movimiento.** Si la persona pide menos movimiento, el cajón entra de golpe y el fondo no se mueve aparte.

## Encaja con

- `paper-tabs`, `paper-input` y `paper-icon-button` en una barra; `paper-listbox` y `paper-toggle-button` en el cajón. <!-- prueba: app-layout: barra, cabecera y cajón encajan con las demás piezas -->
- Un menú o un diálogo abiertos en el contenido salen por delante de la cabecera y del cajón. <!-- prueba: lo que se abre dentro de una página con barra y cajón sale por delante de los dos -->

## Dependencias

- `iron-behaviors`: reconocer lo que no es una barra, y saber si se pide menos movimiento.
- `iron-media-query`: saber si hay sitio para el cajón.
- `iron-overlay-behavior`: que el tabulador no salga del cajón.
- `iron-resizable-behavior`: volver a medir cuando cambia el tamaño.
- `iron-scroll-target-behavior`: seguir lo que se desplaza.

## Diferencias con Polymer

Hace lo de `@polymer/app-layout` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El botón del cajón se escondía con el CSS de la página | Se esconde solo cuando hay sitio |
| Un cajón suelto se abría por código | Con `drawer-toggle="id"` |
| No se cerraba al elegir | Con `close-on-activate` |
| Al cerrar el cajón se perdía el foco | Vuelve a donde estaba |
| Un diálogo en el contenido quedaba detrás de la cabecera | Sale por delante |
| Los fondos se ponían con mezclas de CSS | Con `::part()` |
| `--app-grid-expandible-item` era una mezcla | El atributo `expandible` |

## Limitaciones

- Dentro de un marco hay que darle `transform`, como en esta página, o el cajón ocupará la ventana.
- `app-header` suelta no deja su hueco en el contenido: eso lo hace `app-header-layout`.
- Con `fullbleed` el contenido se reparte el alto: lo que tenga un `height` fijo se encoge para caber. Use `min-height`.
- Con el cajón abierto, la página de debajo no se desplaza.

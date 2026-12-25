La barra de arriba de una pantalla: el título, el botón de menú y unas pocas acciones. Puede tener una, dos o tres alturas.

## Demostración

```html playground justify=start|center|end|justified|around --paper-toolbar-height --paper-toolbar-background --paper-toolbar-color
<paper-toolbar aria-label="Foto">
  <paper-icon-button slot="top" icon="arrow-back" alt="Volver"></paper-icon-button>
  <paper-icon-button slot="top" icon="favorite" alt="Favorita"></paper-icon-button>
  <paper-icon-button slot="top" icon="delete" alt="Borrar"></paper-icon-button>
</paper-toolbar>
```

## Cuándo usarlo

Para una barra sencilla: la de una tarjeta, un panel o una pantalla que no se desplaza.

| Si hace falta | Es mejor |
| --- | --- |
| Que se encoja o se esconda al desplazar la página | `app-toolbar` dentro de `app-header` |
| Una barra de Material con todo ya colocado | `paper-app-bar` |
| Cambiar de sección desde abajo | `paper-navigation-bar` |

Polymer dejó `paper-toolbar` en desuso en favor de `app-layout`. Aquí se mantiene, y encaja con las demás piezas.

## Uso básico

Cada cosa lleva su `slot`: `top`, `middle` o `bottom`. El título lleva `class="title"`.

```html demo
<paper-toolbar>
  <paper-icon-button slot="top" icon="menu" alt="Menú"></paper-icon-button>
  <span slot="top" class="title">Recibidos</span>
  <paper-icon-button slot="top" icon="search" alt="Buscar"></paper-icon-button>
</paper-toolbar>

<script type="module">
  import '@peipers/paper-toolbar';
  import '@peipers/paper-icon-button';
  import '@peipers/iron-icons';
</script>
```

```js check
const barra = stage.querySelector('paper-toolbar');
await settle(barra);
const titulo = stage.querySelector('.title');
await until(() => barra.getAttribute('aria-labelledby') === titulo.id, 'el título le da nombre');
```

## Ejemplos

### Tres alturas

`tall` tiene tres secciones; `medium-tall`, dos: la de arriba y otra, que se llena con `middle` o con `bottom`, pero no con los dos.

```html demo
<paper-toolbar class="tall">
  <paper-icon-button slot="top" icon="menu" alt="Menú"></paper-icon-button>
  <span slot="middle" class="title">Viaje a la costa</span>
  <span slot="bottom" class="title">Doce fotos</span>
  <paper-icon-button slot="bottom" icon="content-copy" alt="Copiar"></paper-icon-button>
</paper-toolbar>
```

```js check
const barra = stage.querySelector('paper-toolbar');
const seccion = barra.shadowRoot.querySelector('[part~=top-bar]');
equal(barra.offsetHeight, seccion.offsetHeight * 3, 'tres secciones');
```

### Con pestañas o progreso al pie

`class="fit"` ocupa todo el ancho, pegado abajo.

```html demo
<paper-toolbar class="medium-tall">
  <span slot="top" class="title">Mi cuenta</span>
  <paper-tabs slot="bottom" class="fit" selected="0">
    <paper-tab>Datos</paper-tab>
    <paper-tab>Pagos</paper-tab>
  </paper-tabs>
</paper-toolbar>
```

```js check
const barra = stage.querySelector('paper-toolbar');
const pestanas = stage.querySelector('paper-tabs');
equal(pestanas.offsetWidth, barra.offsetWidth, 'de lado a lado');
stage.querySelectorAll('paper-tab')[1].click();
await until(() => pestanas.selected === 1, 'se eligen');
```

### Con controles

Toman el color del texto de la barra, sin poner nada.

```html demo
<paper-toolbar>
  <span slot="top" class="title">Mapa</span>
  <paper-checkbox slot="top">Tráfico</paper-checkbox>
</paper-toolbar>
```

```js check
const barra = stage.querySelector('paper-toolbar');
const casilla = stage.querySelector('paper-checkbox');
equal(getComputedStyle(casilla).color, getComputedStyle(barra).color, 'el mismo color');
```

## Anatomía

```html anatomy
<paper-toolbar class="tall" style="width: 240px">
  <paper-icon-button slot="top" icon="menu" alt="Menú"></paper-icon-button>
  <span slot="middle" class="title">Título</span>
  <paper-icon-button slot="bottom" icon="search" alt="Buscar"></paper-icon-button>
</paper-toolbar>
```

1. **Arriba** (`::part(top-bar)`, derecha): la única sección con una sola altura.
2. **Medio** (`::part(middle-bar)`, izquierda): con `tall` y `medium-tall`.
3. **Abajo** (`::part(bottom-bar)`, derecha): con `tall` y `medium-tall`.
4. **Título** (`.title`, derecha): de 20 px. Si no cabe, se corta con puntos.

## Estructura interna

```html structure
<div id="topBar" part="bar top-bar" class="toolbar-tools">
  <slot name="top"></slot>
</div>
<div id="middleBar" part="bar middle-bar" class="toolbar-tools">
  <slot name="middle"></slot>
</div>
<div id="bottomBar" part="bar bottom-bar" class="toolbar-tools">
  <slot name="bottom"></slot>
</div>
<slot class="helpers"></slot>
```

El último hueco solo enseña lo que no ocupa sitio: un `paper-tooltip`, un diálogo o un aviso.

## Estilos internos

<!-- css :host -->

El título deja sitio a la izquierda para el botón de menú, lo haya o no:

<!-- css .toolbar-tools > ::slotted(.title) -->

## Personalización

```html demo
<style>
  .clara {
    --paper-toolbar-background: #fff;
    --paper-toolbar-color: #212121;
    --paper-toolbar-height: 48px;
    --paper-toolbar-sm-height: 48px;
  }
</style>

<paper-toolbar class="clara">
  <span slot="top" class="title">Ajustes</span>
</paper-toolbar>
```

```js check
const barra = stage.querySelector('paper-toolbar');
equal(barra.offsetHeight, 48, 'el alto');
equal(getComputedStyle(barra).backgroundColor, 'rgb(255, 255, 255)', 'el fondo');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Una altura | Nada | 64 px; 56 en ventanas de hasta 600 | — | Barra de herramientas, y su título |
| Dos alturas | `class="medium-tall"` | El doble | — | Lo mismo |
| Tres alturas | `class="tall"` | El triple | — | Lo mismo |

Con `class="animate"` el cambio de una altura a otra se anima, salvo que la persona pida menos movimiento.

## Accesibilidad

- **Papel.** Es un `toolbar`. Si es la cabecera de la página, métala en un `<header>`.
- **Nombre.** Se lo dan sus títulos. Sin título, póngale `aria-label`.
- **Título.** Es texto normal. Si es el de la página, use un `<h1 slot="top" class="title">`.
- **Teclado.** No tiene el suyo: con el tabulador se pasa por cada botón.
- **Idiomas de derecha a izquierda.** Con `dir="rtl"` se refleja entera.

## Encaja con

- `paper-slider`: toma su color, y su globo se ve sobre la página. <!-- prueba: en una barra, los deslizadores toman su color y el globo se ve sobre la página -->
- `paper-swatch-picker`: abierto desde la barra, su panel conserva sus colores. <!-- prueba: abierto desde una barra, el panel no toma sus colores -->
- `paper-date-picker`: su campo cabe en una altura. <!-- prueba: en una barra, el campo de fecha cabe en una altura -->
- `paper-tooltip`: con `for`, sale aunque no lleve `slot`. <!-- prueba: un rótulo hermano se ve también en barra, sufijo, disparador, filas, pestañas y páginas -->
- `paper-checkbox`, `paper-radio-button` y `paper-toggle-button`: toman el color del texto. <!-- prueba: los controles puestos en la barra toman su color de texto -->

## Dependencias

- `iron-behaviors`: qué piezas no ocupan sitio en la barra.
- `paper-styles`: la letra del título.

## Diferencias con Polymer

Se ve como `@polymer/paper-toolbar` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Los mixins `--paper-toolbar`, `--paper-toolbar-medium` y `--paper-toolbar-tall` | CSS normal sobre `paper-toolbar`, `.medium-tall` y `.tall` |
| El mixin `--paper-toolbar-title` | CSS normal sobre su título |
| El mixin `--paper-toolbar-content` | La parte `bar` |
| Las casillas y los campos conservaban sus colores, y no se veían | Toman el color del texto |
| Un rótulo sin `slot` no se veía | Se ve |

## Limitaciones

- Lo que no lleva `slot` no se ve, salvo los rótulos, los diálogos y los avisos.
- No se queda fija arriba: póngale `position: sticky`, o use `app-header`.
- No tiene sombra: póngasela con CSS si va sobre contenido que se desplaza.

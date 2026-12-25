Un destino: el sitio al que lleva una barra, un riel o un cajón de navegación. Tiene un icono, un texto y, si hace falta, una insignia.

## Demostración

```html playground icon active-icon badge disabled noink --paper-navigation-item-color --paper-navigation-item-selected-color --paper-navigation-item-selected-background --paper-navigation-item-ink --paper-navigation-item-focus-background
<paper-navigation-drawer aria-label="Correo" style="width: 240px">
  <paper-navigation-item icon="inbox">Recibidos</paper-navigation-item>
  <paper-navigation-item icon="send">Enviados</paper-navigation-item>
</paper-navigation-drawer>
```

## Cuándo usarlo

Dentro de `paper-navigation-bar`, `paper-navigation-rail` o `paper-navigation-drawer`: son quienes lo activan y lo colocan.

Para una fila que hace algo o se elige, use `paper-item`. Para cambiar de vista dentro de una pantalla, `paper-tabs`.

## Uso básico

```html demo
<paper-navigation-bar aria-label="Principal">
  <paper-navigation-item icon="home">Inicio</paper-navigation-item>
  <paper-navigation-item icon="search">Buscar</paper-navigation-item>
  <paper-navigation-item icon="settings">Ajustes</paper-navigation-item>
</paper-navigation-bar>

<script type="module">
  import '@peipers/paper-navigation-item';
  import '@peipers/paper-navigation-bar';
</script>
```

```js check
const [inicio, buscar] = stage.querySelectorAll('paper-navigation-item');
await until(() => inicio.getAttribute('aria-current') === 'page', 'el primero');
buscar.click();
await until(() => buscar.selected && !inicio.selected, 'el segundo');
```

## Ejemplos

### Que sea un enlace

Con `href` se puede abrir en otra pestaña, como cualquier enlace.

```html demo
<paper-navigation-drawer aria-label="En esta página" style="max-width: 280px">
  <paper-navigation-item icon="visibility" href="#demostracion">
    Demostración
  </paper-navigation-item>
  <paper-navigation-item icon="code" href="#ejemplos">Ejemplos</paper-navigation-item>
</paper-navigation-drawer>
```

```js check
const destino = stage.querySelector('paper-navigation-item');
await settle(destino);
equal(destino.shadowRoot.querySelector('a').getAttribute('href'), '#demostracion', 'el enlace');
```

### Con una insignia

En vertical va sobre el icono. En horizontal, al final de la fila. Con `badge="dot"`, un punto.

```html demo
<paper-navigation-drawer aria-label="Avisos" style="max-width: 280px">
  <paper-navigation-item icon="inbox" badge="12">Recibidos</paper-navigation-item>
  <paper-navigation-item icon="update" badge="dot">Novedades</paper-navigation-item>
</paper-navigation-drawer>
```

```js check
const [recibidos, novedades] = stage.querySelectorAll('paper-navigation-item');
await settle(novedades);
equal(recibidos.shadowRoot.querySelector('paper-badge').label, '12', 'el número');
equal(novedades.shadowRoot.querySelector('paper-badge').dot, true, 'el punto');
```

### Otro icono en el activo

```html demo
<paper-navigation-bar aria-label="Lectura">
  <paper-navigation-item icon="star-border" active-icon="star">
    Favoritos
  </paper-navigation-item>
  <paper-navigation-item icon="bookmark-border" active-icon="bookmark">
    Guardados
  </paper-navigation-item>
  <paper-navigation-item icon="history">Recientes</paper-navigation-item>
</paper-navigation-bar>
```

```js check
const [favoritos, guardados] = stage.querySelectorAll('paper-navigation-item');
const icono = (uno) => uno.shadowRoot.querySelector('iron-icon').icon;
await until(() => icono(favoritos) === 'star', 'el activo');
equal(icono(guardados), 'bookmark-border', 'el otro');
```

## Anatomía

```html anatomy x2
<paper-navigation-item icon="inbox" badge="3" selected style="width: 88px">
  Correo
</paper-navigation-item>
```

1. **Icono** (`::part(icon)`, izquierda): de 24 px.
2. **Insignia** (`paper-badge`, derecha): un `paper-badge`, solo con `badge`.
3. **Texto** (`::part(label)`, abajo): de 12 px; en horizontal, de 14.

## Estructura interna

```html structure
<span id="icon" part="icon">
  <slot name="icon">
    <!-- con icon -->
    <iron-icon></iron-icon>
  </slot>
  <!-- con badge, en vertical o si es un punto -->
  <paper-badge></paper-badge>
</span>
<span id="label" part="label"><slot></slot></span>
<!-- con badge, en horizontal -->
<paper-badge class="trailing"></paper-badge>
<!-- con href -->
<a href="…"></a>
```

## Estilos internos

<!-- css :host([selected]) -->

El velo del foco va encima del fondo del activo, que no lo pierde:

<!-- css :host(:focus)::before -->

## Personalización

```html demo
<style>
  .bosque {
    --paper-navigation-item-selected-color: #1b5e20;
    --paper-navigation-item-selected-background: #e8f5e9;
    --paper-navigation-item-ink: #1b5e20;
  }
</style>

<paper-navigation-drawer class="bosque" aria-label="Rutas" style="max-width: 280px">
  <paper-navigation-item icon="maps:terrain">Senderos</paper-navigation-item>
  <paper-navigation-item icon="maps:map">Mapa</paper-navigation-item>
</paper-navigation-drawer>

<script type="module">
  import '@peipers/iron-icons/maps-icons.js';
</script>
```

```js check
const senderos = stage.querySelector('paper-navigation-item');
await until(() => senderos.selected, 'el activo');
equal(getComputedStyle(senderos).color, 'rgb(27, 94, 32)', 'su color');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | Gris | — | Enlace |
| Activo | Quien lo contiene | El color principal, y `active-icon` | `selected` | Página actual |
| Con el foco | El teclado o el puntero | Un velo | `focused` | Su texto |
| Deshabilitado | `disabled` | Más tenue | `disabled` | Deshabilitado |

## Accesibilidad

- **Papel.** Es un enlace; el activo lleva `aria-current="page"`.
- **Nombre.** Su texto. No lo deje solo con el icono.
- **Teclado.** Lo lleva quien lo contiene: véase `paper-navigation-bar`.

## Encaja con

- `paper-badge`: con texto y con punto. <!-- prueba: insignias: con texto y punto, de paper-badge -->
- `paper-navigation-bar`, `paper-navigation-rail` y `paper-navigation-drawer`: cada uno lo coloca a su manera. <!-- prueba: el menú la expande: ancho, destinos en horizontal, secundarios, cambio de icono; y la repliega -->

## Dependencias

- `iron-behaviors`: ser un enlace de verdad.
- `iron-icon`: el icono.
- `iron-menu-behavior`: lo que comparten la barra, el riel y el cajón: elegir y el teclado.
- `paper-badge`: la insignia.
- `paper-behaviors`: la onda, pulsarlo y el foco.
- `paper-styles`: la letra y los ajustes para los colores forzados del sistema.

## Limitaciones

- El texto no pasa a otra línea ni se recorta: use una o dos palabras.
- Suelto no lleva a ningún sitio, salvo con `href`.

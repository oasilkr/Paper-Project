Una columna de destinos junto al borde de la ventana. Replegada enseña los iconos con su texto debajo; expandida, el texto va al lado.

## Demostración

```html playground expanded align=center disabled --paper-navigation-rail-width --paper-navigation-rail-expanded-width --paper-navigation-rail-background-color --paper-navigation-item-color --paper-navigation-item-selected-color --paper-navigation-item-selected-background --paper-navigation-item-ink
<paper-navigation-rail aria-label="Principal" style="height: 280px">
  <paper-icon-button slot="menu" icon="menu" aria-label="Menú"></paper-icon-button>
  <paper-navigation-item icon="home">Inicio</paper-navigation-item>
  <paper-navigation-item icon="search">Buscar</paper-navigation-item>
  <paper-navigation-item icon="settings">Ajustes</paper-navigation-item>
</paper-navigation-rail>
```

## Cuándo usarlo

Para las secciones principales de una aplicación en pantallas medianas y grandes.

| Si hace falta | Es mejor |
| --- | --- |
| Lo mismo en un teléfono | `paper-navigation-bar` |
| Muchos destinos, con secciones | `paper-navigation-drawer` en un `app-drawer` |

## Uso básico

El botón de `slot="menu"` la expande y la repliega solo.

```html demo
<div style="display: flex; height: 280px">
  <paper-navigation-rail for="vista" aria-label="Taller">
    <paper-icon-button slot="menu" icon="menu" expanded-icon="chevron-left"
      aria-label="Menú"></paper-icon-button>
    <paper-navigation-item icon="build">Encargos</paper-navigation-item>
    <paper-navigation-item icon="schedule">Turnos</paper-navigation-item>
  </paper-navigation-rail>
  <iron-pages id="vista" style="padding: 24px">
    <div>Tres encargos</div>
    <div>Turno de tarde</div>
  </iron-pages>
</div>

<script type="module">
  import '@peipers/paper-navigation-rail';
  import '@peipers/paper-icon-button';
  import '@peipers/iron-pages';
</script>
```

```js check
const riel = stage.querySelector('paper-navigation-rail');
const menu = stage.querySelector('paper-icon-button');
await settle(riel);
menu.click();
await until(() => riel.expanded && menu.getAttribute('aria-expanded') === 'true', 'expandida');
menu.click();
stage.querySelectorAll('paper-navigation-item')[1].click();
const vista = stage.querySelector('iron-pages');
await until(() => vista.selectedItem.textContent === 'Turno de tarde', 'la página');
```

## Ejemplos

### Con un botón de acción y destinos secundarios

Los que llevan `secondary` solo se ven con el riel expandido.

```html demo
<paper-navigation-rail expanded aria-label="Notas" style="height: 320px">
  <paper-fab slot="fab" mini icon="add" aria-label="Nueva nota"></paper-fab>
  <paper-navigation-item icon="description">Notas</paper-navigation-item>
  <paper-navigation-item icon="archive" secondary>Archivo</paper-navigation-item>
  <paper-navigation-item icon="delete" secondary>Papelera</paper-navigation-item>
</paper-navigation-rail>
```

```js check
const riel = stage.querySelector('paper-navigation-rail');
const archivo = stage.querySelectorAll('paper-navigation-item')[1];
equal(getComputedStyle(archivo).display, 'flex', 'a la vista');
riel.toggle(false);
await until(() => getComputedStyle(archivo).display === 'none', 'fuera');
```

### Por encima del contenido

Con `modal`, expandirla no mueve lo demás. Se cierra con la capa, con Escape o al elegir.

```html demo
<div style="display: flex; height: 240px">
  <paper-navigation-rail modal aria-label="Fotos">
    <paper-icon-button slot="menu" icon="menu" aria-label="Menú"></paper-icon-button>
    <paper-navigation-item icon="image:photo-library">Fotos</paper-navigation-item>
    <paper-navigation-item icon="image:photo-album">Álbumes</paper-navigation-item>
  </paper-navigation-rail>
  <p style="padding: 0 24px">Este texto no se mueve.</p>
</div>

<script type="module">
  import '@peipers/iron-icons/image-icons.js';
</script>
```

```js check
const riel = stage.querySelector('paper-navigation-rail');
const texto = stage.querySelector('p');
await settle(riel);
const antes = texto.getBoundingClientRect().left;
riel.toggle(true);
await settle(riel);
equal(texto.getBoundingClientRect().left, antes, 'no se mueve');
riel.shadowRoot.querySelector('[part=scrim]').click();
await until(() => !riel.expanded, 'cerrada');
```

## Anatomía

```html anatomy
<paper-navigation-rail aria-label="Principal" style="height: 240px">
  <paper-icon-button slot="menu" icon="menu" aria-label="Menú"></paper-icon-button>
  <paper-navigation-item icon="home">Inicio</paper-navigation-item>
  <paper-navigation-item icon="search">Buscar</paper-navigation-item>
</paper-navigation-rail>
```

1. **Botón de menú** (`paper-icon-button`, izquierda): arriba del todo.
2. **Destino activo** (`paper-navigation-item`, derecha): un `paper-navigation-item`.
3. **Columna** (`::part(panel)`, abajo): de 72 px de ancho; expandida, de 256.

## Estructura interna

```html structure
<!-- con modal -->
<div id="scrim" part="scrim"></div>
<div id="panel" part="panel">
  <div id="top"><slot name="menu"></slot><slot name="fab"></slot></div>
  <div id="items" part="items"><slot></slot></div>
  <div id="bottom"><slot name="footer"></slot></div>
</div>
```

## Estilos internos

<!-- css #panel -->

## Personalización

```html demo
<style>
  .arena {
    --paper-navigation-rail-background-color: #fff8e1;
    --paper-navigation-rail-width: 88px;
    --paper-navigation-item-color: #5d4037;
    --paper-navigation-item-selected-color: #bf360c;
  }
</style>

<paper-navigation-rail class="arena" aria-label="Playa" style="height: 160px">
  <paper-navigation-item icon="cloud">Tiempo</paper-navigation-item>
  <paper-navigation-item icon="room">Lugares</paper-navigation-item>
</paper-navigation-rail>
```

```js check
equal(stage.querySelector('paper-navigation-rail').offsetWidth, 88, 'el ancho');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Replegada | Nada | Iconos con el texto debajo | `expanded` es falso | El botón, contraído |
| Expandida | El botón de menú, `expanded` o `toggle()` | Más ancha, y el texto al lado | `expanded`, `expanded-changed` | El botón, expandido |
| Expandida y modal | Lo mismo, con `modal` | Va por encima, con una capa | Los mismos | El foco pasa al destino activo |

## Accesibilidad

- **Papel.** Es `navigation`. Póngale `aria-label`, sobre todo si hay más de una.
- **Botón de menú.** Necesita su propio `aria-label`. `aria-expanded` se lo pone el riel.
- **Con `modal`.** El tabulador no sale de ella mientras está expandida.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Pasa por el menú, el botón de acción y el destino activo |
| Flechas arriba y abajo | Van a otro destino, sin activarlo |
| Inicio y Fin | Van al primero y al último |
| Intro y Espacio | Lo activan |
| Escape | La repliega, con `modal` |

## Encaja con

- `paper-dialog`: dentro no se aplasta ni se sale. <!-- prueba: en un diálogo, el calendario, el riel, los destinos, el mazo y el contenedor de campo no se aplastan ni se salen -->
- `paper-icon-button`: en `slot="menu"`, cambia de icono al expandirla. <!-- prueba: el menú la expande: ancho, destinos en horizontal, secundarios, cambio de icono; y la repliega -->

## Dependencias

- `iron-overlay-behavior`: que el tabulador no salga, con `modal`.
- `paper-navigation-item`: los destinos, y lo que comparte con la barra y el cajón.
- `paper-styles`: la letra y los ajustes para los colores forzados del sistema.

## Limitaciones

- Necesita alto: póngala en una caja flexible que ocupe el de la ventana.
- No pasa sola a ser una barra en pantallas pequeñas: lo decide la página, con `iron-media-query`.

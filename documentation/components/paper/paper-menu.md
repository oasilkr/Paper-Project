Un menú de acciones que sale sobre la página: debajo de un botón o donde se pulsa con el botón derecho. Admite submenús.

## Demostración

```html playground trigger=contextmenu disabled --paper-menu-background-color --paper-menu-color --paper-menu-min-width
<paper-button raised id="archivo">Archivo</paper-button>

<paper-menu for="archivo">
  <paper-item value="nuevo">Nuevo</paper-item>
  <paper-item value="abrir">Abrir</paper-item>
  <paper-divider></paper-divider>
  <paper-item>Exportar
    <paper-menu>
      <paper-item value="pdf">PDF</paper-item>
      <paper-item value="csv">CSV</paper-item>
    </paper-menu>
  </paper-item>
</paper-menu>
```

```js check
const menu = stage.querySelector('paper-menu');
const boton = stage.querySelector('#archivo');
boton.click();
await until(() => menu.opened && menu.contains(document.activeElement), 'abre y toma el foco');
key(document.activeElement, 'keydown', 'Escape');
await until(() => !menu.opened, 'Escape lo cierra');
```

## Cuándo usarlo

Cuando hay varias acciones sobre lo mismo y no caben a la vista, o se usan poco.

| Si hace falta | Es mejor |
| --- | --- |
| Elegir un valor que se queda puesto | `paper-dropdown-menu` |
| Desplegar una lista, un formulario u otra cosa | `paper-menu-button` |
| Que en un teléfono salga desde abajo | `paper-bottom-sheet` |
| Dos o tres acciones muy usadas | `paper-icon-button` en una `paper-toolbar` |

## Uso básico

`for` lleva el `id` de lo que lo abre. Cada acción es un `paper-item` con su `value`.

```html demo
<paper-icon-button id="mas" icon="more-vert" alt="Más acciones"></paper-icon-button>
<span id="hecho" role="status"></span>

<paper-menu id="acciones" for="mas">
  <paper-item value="compartir">Compartir</paper-item>
  <paper-item value="duplicar">Duplicar</paper-item>
</paper-menu>

<script type="module">
  import '@peipers/paper-menu';
  import '@peipers/paper-icon-button';
  import '@peipers/iron-icons';

  document.getElementById('acciones').addEventListener('menu-select', (event) => {
    document.getElementById('hecho').textContent = event.detail.value;
  });
</script>
```

```js check
const menu = stage.querySelector('paper-menu');
stage.querySelector('#mas').click();
await until(() => menu.opened, 'abre');
stage.querySelector('[value=duplicar]').click();
await until(() => !menu.opened, 'elegir lo cierra');
equal(stage.querySelector('#hecho').textContent, 'duplicar', 'y avisa');
```

## Ejemplos

### Con el botón derecho

`trigger="contextmenu"` lo abre donde se pulsa. Con `click contextmenu` vale de las dos maneras.

```html demo
<paper-card id="foto" style="width: 240px">
  <div class="card-content">Pulse aquí con el botón derecho</div>
</paper-card>

<paper-menu for="foto" trigger="contextmenu" aria-label="Foto">
  <paper-icon-item>
    <iron-icon slot="item-icon" icon="content-copy"></iron-icon>
    Copiar
  </paper-icon-item>
  <paper-icon-item>
    <iron-icon slot="item-icon" icon="delete"></iron-icon>
    Eliminar
  </paper-icon-item>
</paper-menu>
```

```js check
const menu = stage.querySelector('paper-menu');
const foto = stage.querySelector('#foto');
foto.scrollIntoView({ block: 'center' });
const { left, top } = foto.getBoundingClientRect();
const donde = { clientX: left + 20, clientY: top + 10, bubbles: true, cancelable: true };
foto.dispatchEvent(new MouseEvent('contextmenu', donde));
await until(() => menu.opened && menu.offsetWidth > 0, 'abre');
equal(Math.abs(menu.getBoundingClientRect().left - left - 20) < 2, true, 'donde se pulsó');
menu.close();
```

### Que siga abierto

Si se cancela `menu-select`, el menú no se cierra. Sirve para acciones que se repiten.

```html demo
<paper-button id="tamano">Tamaño: 14</paper-button>

<paper-menu id="letra" for="tamano">
  <paper-item value="1">Más grande</paper-item>
  <paper-item value="-1">Más pequeña</paper-item>
</paper-menu>

<script type="module">
  let puntos = 14;
  document.getElementById('letra').addEventListener('menu-select', (event) => {
    event.preventDefault();
    puntos += Number(event.detail.value);
    document.getElementById('tamano').textContent = `Tamaño: ${puntos}`;
  });
</script>
```

```js check
const menu = stage.querySelector('paper-menu');
stage.querySelector('#tamano').click();
await until(() => menu.opened, 'abre');
stage.querySelector('[value="1"]').click();
stage.querySelector('[value="1"]').click();
equal(stage.querySelector('#tamano').textContent, 'Tamaño: 16', 'dos veces');
equal(menu.opened, true, 'sigue abierto');
menu.close();
```

### En cada fila de una lista

El botón va en `slot="item-action"`: abre el menú sin elegir la fila.

```html demo
<paper-listbox aria-label="Informes" style="max-width: 320px">
  <paper-item>
    Ventas
    <paper-icon-button slot="item-action" id="ventas" icon="more-vert" alt="Acciones">
    </paper-icon-button>
  </paper-item>
</paper-listbox>

<paper-menu for="ventas">
  <paper-item>Renombrar</paper-item>
  <paper-item disabled>Archivar</paper-item>
</paper-menu>
```

```js check
const menu = stage.querySelector('paper-menu');
stage.querySelector('#ventas').click();
await until(() => menu.opened, 'abre');
equal(stage.querySelector('paper-listbox').selected == null, true, 'la fila no se elige');
menu.close();
```

### Desde el código

`openFor()` lo abre junto a cualquier elemento, y `openAt()` en un punto de la ventana.

```html demo
<paper-button id="uno">Uno</paper-button>
<paper-button id="dos">Dos</paper-button>

<paper-menu id="comun" aria-label="Acciones">
  <paper-item>Mover</paper-item>
  <paper-item>Quitar</paper-item>
</paper-menu>

<script type="module">
  const comun = document.getElementById('comun');
  for (const id of ['uno', 'dos']) {
    const boton = document.getElementById(id);
    boton.addEventListener('click', () => comun.openFor(boton));
  }
</script>
```

```js check
const menu = stage.querySelector('paper-menu');
const dos = stage.querySelector('#dos');
dos.scrollIntoView({ block: 'center' });
dos.click();
await until(() => menu.opened && menu.offsetWidth > 0, 'abre');
const lejos = menu.getBoundingClientRect().left - dos.getBoundingClientRect().left;
equal(Math.abs(lejos) < 2, true, 'debajo del segundo');
menu.close();
```

## Anatomía

```html anatomy
<paper-card style="width: 200px; height: 200px; contain: layout">
  <paper-menu aria-label="Archivo" style="width: 184px">
    <paper-item>Nuevo</paper-item>
    <paper-divider></paper-divider>
    <paper-item class="sub">Exportar
      <paper-menu><paper-item>PDF</paper-item></paper-menu>
    </paper-item>
  </paper-menu>
</paper-card>
```

```js anatomy
document.querySelector('paper-menu').openAt(8, 8);
```

1. **Acción** (`paper-item`, derecha): una fila de 48 px. La que tiene el foco lleva un velo gris.
2. **Separador** (`paper-divider`, izquierda): agrupa acciones, con 8 px por encima y por debajo.
3. **Acción con submenú** (`.sub`, abajo): lleva una punta de flecha al final.
4. **Menú** (`paper-menu`, arriba): de 112 px de ancho como poco y 280 como mucho.

## Estructura interna

```html structure
<slot></slot>
```

Las filas son de la página. El menú pone la superficie, el teclado y la punta de flecha de los submenús.

## Estilos internos

<!-- css :host -->

La punta de flecha de una acción con submenú:

<!-- css ::slotted(paper-item[aria-haspopup])::after -->

## Personalización

```html demo
<style>
  .noche {
    --paper-menu-background-color: #263238;
    --paper-menu-color: #eceff1;
    --paper-menu-min-width: 160px;
  }
</style>

<paper-button id="noche-abrir">De otro color</paper-button>
<paper-menu class="noche" for="noche-abrir">
  <paper-item>Uno</paper-item>
  <paper-item>Dos</paper-item>
</paper-menu>
```

```js check
const menu = stage.querySelector('paper-menu');
stage.querySelector('paper-button').click();
await until(() => menu.offsetWidth > 0, 'abre');
const { backgroundColor, color } = getComputedStyle(menu);
equal(backgroundColor, 'rgb(38, 50, 56)', 'el fondo');
equal(color, 'rgb(236, 239, 241)', 'la letra');
equal(menu.offsetWidth, 160, 'el ancho');
menu.close();
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrado | Nada | No se ve | `opened` falso | En el botón: «menú, contraído» |
| Abierto | Lo de `for`, `open()` u `opened` | Encima de la página, junto al botón | `opened-changed` | El menú y su primera acción |
| Acción con el foco | Las flechas o el puntero | Un velo gris en la fila | `focusedItem` | La acción |
| Acción deshabilitada | `disabled` en el `paper-item` | Gris | — | Se salta |
| Submenú abierto | El puntero, un clic o la flecha de lado | Otro menú, al lado | `opened` en él | La acción, como expandida |
| Elegida una acción | Clic, Intro o Espacio | Se cierra todo | `menu-select` | El foco vuelve al botón |

## Accesibilidad

- **Papel.** `menu`, y sus acciones, `menuitem`.
- **Nombre.** El del elemento que lo abre; un submenú, el de su fila. Con `aria-label` se le pone otro. Hace falta ponérselo si no lo abre un botón.
- **Foco.** Al abrir va a la primera acción y al cerrar vuelve a donde estaba.
- **Botón derecho.** Un menú que solo sale así no se descubre: ofrezca lo mismo con un botón.

| Tecla | Qué hace |
| --- | --- |
| Flecha abajo, en el botón | Lo abre |
| Flechas arriba y abajo | Van de una acción a otra |
| Inicio y Fin | Van a la primera y a la última |
| Una letra o varias | Van a la acción que empieza así |
| Intro y Espacio | Eligen la acción, o abren su submenú |
| Flecha derecha | Abre el submenú |
| Flecha izquierda | Lo cierra |
| Escape | Cierra el menú de encima |
| Tabulador | Los cierra todos |

De derecha a izquierda, las flechas de los lados se cambian.

## Encaja con

- `paper-listbox`: en una fila, abrirlo y elegir no la tocan. <!-- prueba: paper-menu en una fila: el botón abre el menú sin elegir la fila; elegir una acción la cierra -->
- `paper-dialog`: Escape cierra antes el menú. <!-- prueba: paper-menu en un diálogo: Escape cierra primero el menú y luego el diálogo -->
- `paper-dialog`: no toma sus márgenes y sale pegado al botón. <!-- prueba: paper-menu en un diálogo: no toma los márgenes del diálogo y sale pegado al botón -->
- `paper-dropdown-menu`: con los dos en la página, cada uno abre y cierra lo suyo. <!-- prueba: paper-menu con un paper-dropdown-menu abierto: no se estorban -->
- `paper-divider`: entre las acciones no cuenta como una. <!-- prueba: paper-divider: entre las opciones de un menú no es una opción; en una tarjeta ocupa el ancho -->
- `paper-item` con `href`: la acción es un enlace. <!-- prueba: una acción con href es un enlace: se elige una vez, cierra el menú y se sigue -->
- Un botón que llega después, o se cambia por otro con el mismo `id`: lo encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-menu, for -->

## Dependencias

- `iron-menu-behavior`: el recorrido con el teclado y la búsqueda por letras.
- `iron-overlay-behavior`: quién está encima, Escape y los clics fuera.
- `iron-behaviors`: leer el texto de una fila.
- `paper-item`: las acciones.
- `paper-divider`: los separadores.
- `paper-styles`: el borde con los colores forzados del sistema.

## Limitaciones

- Se coloca respecto de la ventana. Dentro de algo con `transform` sale desplazado: póngalo al final del `body`.
- Se queda donde se abrió si la página se desplaza.
- Lo de `for` tiene que estar en el mismo documento o en el mismo shadow root que él.
- No mide más de 280 px de ancho. Un texto más largo pasa de renglón.

Junta un botón con lo que despliega: casi siempre una lista, pero cabe cualquier cosa. Al elegir en la lista, se cierra.

## Demostración

```html playground horizontal-align=center|right vertical-align=middle|bottom no-overlap horizontal-offset vertical-offset ignore-select close-on-activate no-animations disabled --paper-menu-button-dropdown-background
<paper-menu-button>
  <paper-button raised slot="dropdown-trigger">Ordenar</paper-button>
  <paper-listbox slot="dropdown-content" selected="0">
    <paper-item>Por nombre</paper-item>
    <paper-item>Por fecha</paper-item>
    <paper-item>Por tamaño</paper-item>
  </paper-listbox>
</paper-menu-button>
```

```js check
const menu = stage.querySelector('paper-menu-button');
stage.querySelector('paper-button').click();
await until(() => menu.contentElement.contains(document.activeElement), 'abre y toma el foco');
stage.querySelectorAll('paper-item')[1].click();
await until(() => !menu.opened, 'elegir lo cierra');
equal(stage.querySelector('paper-listbox').selected, 1, 'y queda elegido');
```

## Cuándo usarlo

Para que un botón despliegue una lista en la que algo queda elegido, o un panel pequeño.

| Si hace falta | Es mejor |
| --- | --- |
| Acciones, sin nada elegido, o submenús | `paper-menu` |
| Un campo de formulario | `paper-dropdown-menu` |
| Contenido largo o que haya que contestar | `paper-dialog` |

## Uso básico

El botón va en `slot="dropdown-trigger"` y la lista, en `slot="dropdown-content"`.

```html demo
<paper-menu-button>
  <paper-icon-button slot="dropdown-trigger" icon="sort" alt="Ordenar">
  </paper-icon-button>
  <paper-listbox slot="dropdown-content">
    <paper-item>Por nombre</paper-item>
    <paper-item>Por fecha</paper-item>
  </paper-listbox>
</paper-menu-button>

<script type="module">
  import '@peipers/paper-menu-button';
  import '@peipers/paper-icon-button';
  import '@peipers/paper-listbox';
  import '@peipers/paper-item';
  import '@peipers/iron-icons';
</script>
```

```js check
const menu = stage.querySelector('paper-menu-button');
const boton = stage.querySelector('paper-icon-button');
boton.click();
await until(() => boton.getAttribute('aria-expanded') === 'true', 'abre');
boton.click();
await until(() => !menu.opened, 'otra vez, cierra');
```

## Ejemplos

### Debajo del botón

De serie sale encima del botón y lo tapa. Con `no-overlap` sale debajo.

```html demo
<paper-menu-button no-overlap>
  <paper-button raised slot="dropdown-trigger">Vista</paper-button>
  <paper-listbox slot="dropdown-content">
    <paper-item>Lista</paper-item>
    <paper-item>Cuadrícula</paper-item>
  </paper-listbox>
</paper-menu-button>
```

```js check
const menu = stage.querySelector('paper-menu-button');
menu.scrollIntoView({ block: 'center' });
stage.querySelector('paper-button').click();
await until(() => menu.contentElement.contains(document.activeElement), 'abre');
const boton = menu.getBoundingClientRect();
equal(menu.contentElement.getBoundingClientRect().top >= boton.bottom - 1, true, 'debajo');
menu.close();
```

### Marcar varias

Con `ignore-select`, elegir no lo cierra. Se cierra con Escape o pulsando fuera.

```html demo
<paper-menu-button ignore-select no-overlap>
  <paper-button raised slot="dropdown-trigger">Columnas</paper-button>
  <paper-listbox slot="dropdown-content" multi>
    <paper-item checkbox>Nombre</paper-item>
    <paper-item checkbox>Fecha</paper-item>
    <paper-item checkbox>Importe</paper-item>
  </paper-listbox>
</paper-menu-button>
```

```js check
const menu = stage.querySelector('paper-menu-button');
const filas = stage.querySelectorAll('paper-item');
stage.querySelector('paper-button').click();
await until(() => menu.contentElement.contains(document.activeElement), 'abre');
filas[0].click();
filas[2].click();
equal(stage.querySelector('paper-listbox').selectedValues.length, 2, 'dos marcadas');
equal(menu.opened, true, 'sigue abierto');
menu.close();
```

### Alineado a la derecha

`horizontal-align` y `vertical-align` dicen qué lados coinciden. Con `dynamic-align`, si no cabe, cambia de lado; y si tampoco, se corre lo justo.

```html demo
<div style="display: flex; justify-content: flex-end">
  <paper-menu-button horizontal-align="right" dynamic-align>
    <paper-button raised slot="dropdown-trigger">Cuenta</paper-button>
    <paper-listbox slot="dropdown-content">
      <paper-item>Mi perfil</paper-item>
      <paper-item>Cerrar sesión</paper-item>
    </paper-listbox>
  </paper-menu-button>
</div>
```

```js check
const menu = stage.querySelector('paper-menu-button');
menu.scrollIntoView({ block: 'center' });
stage.querySelector('paper-button').click();
await until(() => menu.contentElement.contains(document.activeElement), 'abre');
await wait(500);
const derecha = menu.contentElement.getBoundingClientRect().right;
equal(Math.abs(derecha - menu.getBoundingClientRect().right) < 2, true, 'por la derecha');
menu.close();
```

### Con otro contenido

Lo de dentro puede ser un formulario. Un botón puede cerrarlo con `close()`.

```html demo
<paper-menu-button id="filtro" no-overlap>
  <paper-button raised slot="dropdown-trigger">Filtrar</paper-button>
  <div slot="dropdown-content" role="group" style="padding: 8px 16px; width: 200px">
    <paper-input label="Desde"></paper-input>
    <paper-button id="aplicar">Aplicar</paper-button>
  </div>
</paper-menu-button>

<script type="module">
  document.getElementById('aplicar').addEventListener('click', () => {
    document.getElementById('filtro').close();
  });
</script>
```

```js check
const menu = stage.querySelector('paper-menu-button');
stage.querySelector('[slot=dropdown-trigger]').click();
await until(() => menu.contentElement.offsetWidth > 0, 'abre');
stage.querySelector('#aplicar').click();
await until(() => !menu.opened, 'su botón lo cierra');
```

### Con otro movimiento

`animation` cambia cómo sale: `fade`, `scale`, `slide-down`, `slide-up`, `slide-left`, `slide-right` o `none`.

```html demo
<paper-menu-button animation="fade" no-overlap>
  <paper-button raised slot="dropdown-trigger">Idioma</paper-button>
  <paper-listbox slot="dropdown-content">
    <paper-item>Español</paper-item>
    <paper-item>Francés</paper-item>
  </paper-listbox>
</paper-menu-button>
```

```js check
const menu = stage.querySelector('paper-menu-button');
const abierto = count(menu, 'paper-dropdown-open');
menu.open();
await until(() => menu.contentElement.contains(document.activeElement), 'abre');
equal(abierto(), 1, 'avisa una vez');
menu.close();
await until(() => !menu.contentElement.offsetWidth, 'termina de irse');
```

## Anatomía

```html anatomy
<paper-card style="width: 220px; height: 200px">
  <paper-menu-button no-overlap no-animations>
    <paper-button raised slot="dropdown-trigger">Ordenar</paper-button>
    <paper-listbox slot="dropdown-content" style="width: 180px">
      <paper-item>Por nombre</paper-item>
      <paper-item>Por fecha</paper-item>
    </paper-listbox>
  </paper-menu-button>
</paper-card>
```

```js anatomy
document.querySelector('paper-menu-button').open();
```

1. **Disparador** (`paper-button`, arriba): lo que se pulsa. Alrededor quedan 8 px.
2. **Contenido** (`paper-listbox`, abajo): sale sobre la página, con las esquinas de 2 px y la sombra de una tarjeta.

## Estructura interna

```html structure
<div id="trigger">
  <slot name="dropdown-trigger"></slot>
</div>
<iron-dropdown id="dropdown">
  <div slot="dropdown-content" class="dropdown-content">
    <slot id="content" name="dropdown-content"></slot>
  </div>
</iron-dropdown>
<slot class="helpers"></slot>
```

## Estilos internos

<!-- css :host -->

La caja de lo que se despliega:

<!-- css .dropdown-content -->

## Personalización

```html demo
<style>
  .noche {
    --paper-menu-button-dropdown-background: #263238;
    --paper-listbox-background-color: transparent;
    --paper-listbox-color: #eceff1;
  }
</style>

<paper-menu-button class="noche" no-overlap no-animations>
  <paper-button raised slot="dropdown-trigger">De otro color</paper-button>
  <paper-listbox slot="dropdown-content">
    <paper-item>Uno</paper-item>
    <paper-item>Dos</paper-item>
  </paper-listbox>
</paper-menu-button>
```

```js check
const menu = stage.querySelector('paper-menu-button');
await settle(menu);
const caja = menu.shadowRoot.querySelector('.dropdown-content');
equal(getComputedStyle(caja).backgroundColor, 'rgb(38, 50, 56)', 'el fondo');
```

Los 8 px de alrededor del botón se quitan con `padding: 0` sobre `paper-menu-button`.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrado | Nada | Solo el botón | `opened` falso | El botón, contraído |
| Abierto | Pulsar el botón u `open()` | Sale el contenido, creciendo | `opened`, `paper-dropdown-open` | La lista, con el nombre del botón |
| Elegido algo | Pulsar una fila | Se cierra | `iron-select`, `paper-dropdown-close` | El foco vuelve al botón |
| Deshabilitado | `disabled` | El texto, gris | `disabled` | No disponible |

## Accesibilidad

- **Papel.** El conjunto es un `group`. El botón lleva `aria-haspopup` y `aria-expanded`.
- **Nombre.** La lista toma el del botón, salvo que traiga `aria-label` o `aria-labelledby`.
- **Foco.** Al abrir va al contenido y al cerrar vuelve al botón.
- **Movimiento.** Si la persona pide menos movimiento, se abre y se cierra sin él.

| Tecla | Qué hace |
| --- | --- |
| Intro y Espacio, en el botón | Lo abren |
| Escape | Lo cierra |
| Las de `paper-listbox` | Recorren y eligen, si dentro hay una lista |

## Encaja con

- `paper-listbox`: elegir lo cierra, y la lista toma el nombre del botón. <!-- prueba: el menú se llama como el disparador, salvo que traiga su nombre -->
- `paper-expansion-panel`: abrir un panel de dentro no lo cierra. <!-- prueba: dentro de un menú desplegable, abrir un panel no cierra el menú -->
- `iron-collapse`: tampoco un pliegue. <!-- prueba: un pliegue dentro de un desplegable no lo cierra al abrirse -->
- `paper-toolbar`: puesto en una barra, lo que sale no toma sus colores. <!-- prueba: abierto desde una barra, el panel no toma sus colores -->
- `paper-item`: abierto desde una fila, las teclas no mueven la lista de fuera. <!-- prueba: las teclas de un menú abierto desde una fila no mueven la lista -->
- `paper-radio-group` y `paper-tabs`: elegir en ellos dentro del menú no lo cierra. <!-- prueba: elegir en una pieza anidada no cierra el menú -->

## Dependencias

- `iron-dropdown`: la caja que se despliega, con su sitio y su cierre.
- `iron-fit-behavior`: los nombres de las alineaciones.
- `iron-behaviors`: `disabled`, el foco y saber de quién es una elección.
- `neon-animation`: las animaciones de apertura y cierre.
- `paper-styles`: el borde con los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-menu-button` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Otro movimiento pedía `openAnimationConfig` y registrar la animación | Basta con `animation` |
| Los mixins `--paper-menu-button`, `-disabled`, `-dropdown` y `-content` | CSS normal sobre los elementos de la página |
| Si el contenido cambiaba de tamaño, seguía con el alto de antes | Se ajusta solo |
| Elegir en una pieza de dentro, como unas pestañas, lo cerraba | Solo cuentan las elecciones de la lista |
| La lista no tenía nombre | Toma el del botón |

## Limitaciones

- La página no se desplaza con él abierto, salvo con `allow-outside-scroll`.
- Deshabilitarlo no deshabilita el botón de dentro: póngale también `disabled`.
- La flecha abajo en el botón no lo abre; en `paper-menu`, sí.

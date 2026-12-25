Un botón redondo que solo lleva un icono. La onda sale del centro, y con el foco del teclado se queda puesta. Puede quedarse activo y cambiar entonces de icono.

## Demostración

```html playground icon active-icon toggles active disabled noink --paper-icon-button-ink-color --paper-icon-button-disabled-text
<paper-icon-button icon="favorite" alt="Favorito"></paper-icon-button>
```

## Cuándo usarlo

Para una acción que se reconoce por su dibujo: cerrar, buscar, borrar, abrir un menú. Va bien en barras, al final de una fila y dentro de un campo.

| Si hace falta | Es mejor |
| --- | --- |
| Que se lea lo que hace | `paper-button`, con un icono dentro si se quiere |
| La acción principal de la pantalla, siempre a la vista | `paper-fab` |
| Un `<button>` de verdad, con la misma onda | `paper-icon-button-light`, en este mismo paquete |
| Elegir entre unas pocas opciones | `paper-segmented-button` |

## Uso básico

`alt` es su nombre para el lector de pantalla. Los iconos se importan aparte.

```html demo
<paper-icon-button icon="search" alt="Buscar"></paper-icon-button>

<script type="module">
  import '@peipers/paper-icon-button';
  import '@peipers/iron-icons';
</script>
```

```js check
const boton = stage.querySelector('paper-icon-button');
equal(boton.getAttribute('aria-label'), 'Buscar', 'su nombre');
equal(boton.offsetWidth, 40, 'mide 40 px');
```

## Ejemplos

### Que se queda activo

Con `toggles`, cada pulsación cambia `active`, y `active-icon` es el icono de ese estado. El nombre no debe cambiar: si está activo ya lo anuncia `aria-pressed`.

```html demo
<style>
  .favorito[active] { color: #c2185b; }
</style>

<paper-icon-button class="favorito" toggles icon="favorite-border" active-icon="favorite"
  alt="Favorito"></paper-icon-button>
```

```js check
const boton = stage.querySelector('paper-icon-button');
const icono = () => boton.shadowRoot.querySelector('iron-icon').icon;
equal(icono(), 'favorite-border', 'en reposo');
boton.click();
await settle(boton);
equal(`${icono()} ${boton.getAttribute('aria-pressed')}`, 'favorite true', 'activo');
equal(getComputedStyle(boton).color, 'rgb(194, 24, 91)', 'con su color');
```

### Dentro de un campo

```html demo
<paper-input id="clave" label="Contraseña" type="password">
  <paper-icon-button id="ver" slot="suffix" toggles icon="visibility"
    active-icon="visibility-off" alt="Ver la contraseña"></paper-icon-button>
</paper-input>

<script type="module">
  const ver = document.getElementById('ver');
  ver.addEventListener('change', () => {
    document.getElementById('clave').type = ver.active ? 'text' : 'password';
  });
</script>
```

```js check
const campo = stage.querySelector('paper-input');
stage.querySelector('paper-icon-button').click();
equal(campo.type, 'text', 'se ve');
stage.querySelector('paper-icon-button').click();
equal(campo.type, 'password', 'se oculta');
```

### Al final de una fila

En `slot="item-action"`, pulsarlo no elige la fila.

```html demo
<paper-listbox aria-label="Informes" style="width: 280px">
  <paper-item>Informe de enero
    <paper-icon-button slot="item-action" icon="delete" alt="Borrar"></paper-icon-button>
  </paper-item>
  <paper-item>Informe de febrero
    <paper-icon-button slot="item-action" icon="delete" alt="Borrar"></paper-icon-button>
  </paper-item>
</paper-listbox>
```

```js check
stage.querySelector('paper-icon-button').click();
await wait(30);
equal(stage.querySelector('paper-listbox').selected ?? 'nada', 'nada', 'la fila no se elige');
```

### Sobre un botón nativo

`paper-icon-button-light` pone la onda a un `<button>` de la página, que sigue siendo quien recibe el foco, el teclado y el formulario. Mide 24 px si no se le dice otra cosa.

```html demo
<paper-icon-button-light>
  <button aria-label="Añadir"><iron-icon icon="add"></iron-icon></button>
</paper-icon-button-light>

<script type="module">
  import '@peipers/paper-icon-button/paper-icon-button-light.js';
</script>
```

```js check
const ligero = stage.querySelector('paper-icon-button-light');
equal(ligero.offsetWidth, 24, 'mide 24 px');
equal(ligero.querySelector('button').offsetWidth, 24, 'y el botón lo llena');
```

## Anatomía

Pulsado, para que se vea la onda.

```html anatomy x4
<paper-icon-button icon="favorite" alt="Favorito"></paper-icon-button>
```

```js anatomy
const boton = document.querySelector('paper-icon-button');
const { left, top, width, height } = boton.getBoundingClientRect();
const donde = { clientX: left + width / 2, clientY: top + height / 2 };
boton.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, ...donde }));
for (const onda of boton.shadowRoot.querySelector('paper-ripple').shadowRoot.getAnimations()) {
  onda.pause();
  onda.currentTime = 90;
}
```

1. **Superficie** (`:host`, izquierda): el propio elemento, de 40 px. No se ve, pero toda ella se puede pulsar.
2. **Icono** (`iron-icon`, arriba): ocupa lo que dejan 8 px por cada lado.
3. **Onda** (`.wave`, derecha): un `paper-ripple` redondo que nace en el centro.

## Estructura interna

```html structure paper-icon-button
<iron-icon part="icon"></iron-icon>
<slot></slot>
<!-- desde la primera vez que hace falta -->
<paper-ripple class="circle" id="ink" aria-hidden="true"></paper-ripple>
```

El `<slot>` es solo para un `paper-tooltip` o un `paper-badge`: otra cosa que se ponga dentro no se ve.

```html structure paper-icon-button-light
<slot></slot>
<!-- desde la primera vez que hace falta -->
<paper-ripple class="circle" part="ripple" aria-hidden="true"></paper-ripple>
```

## Estilos internos

El tamaño es el del elemento; el icono llena lo que deja su relleno. Para hacerlo mayor basta con cambiar `width`, `height` y `padding` desde fuera:

<!-- css paper-icon-button :host { display, width, height, padding } -->

<!-- css paper-icon-button iron-icon -->

La onda toma su color de una variable, y si no la hay, del texto del tema:

<!-- css paper-icon-button paper-ripple -->

Deshabilitado:

<!-- css paper-icon-button :host([disabled]) -->

El ligero mide lo que un icono, y el botón que lleva dentro lo llena:

<!-- css paper-icon-button-light :host { width, height } -->

## Personalización

El icono toma el color del elemento. El tamaño, el relleno y lo que pase al pasar el ratón se ponen desde fuera.

```html demo
<style>
  .grande { width: 56px; height: 56px; }
  .rosa { color: #c2185b; --paper-icon-button-ink-color: #c2185b; }
  .rosa:hover { background: rgba(194, 24, 91, 0.08); border-radius: 50%; }
</style>

<paper-icon-button class="grande" icon="alarm" alt="Alarma"></paper-icon-button>
<paper-icon-button class="rosa" icon="alarm" alt="Alarma"></paper-icon-button>
```

```js check
const [grande, rosa] = stage.querySelectorAll('paper-icon-button');
equal(grande.shadowRoot.querySelector('iron-icon').offsetWidth, 40, 'el icono crece con él');
equal(getComputedStyle(rosa).color, 'rgb(194, 24, 91)', 'su color');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | Nada | Ninguna | Botón, con su nombre |
| Con el foco del teclado | El tabulador | La onda se queda puesta | `focused`; `focused-changed` | Botón, con su nombre |
| Pulsado | El puntero o Espacio, mientras dura | Una onda nueva, desde el centro | `pressed` | Nada nuevo |
| Activo | Cada pulsación, con `toggles` | El icono de `active-icon`, si lo hay | `active`; `active-changed` y `change` | `aria-pressed="true"` |
| Deshabilitado | `disabled` | El icono en gris `#9b9b9b` | `disabled`; `disabled-changed` | `aria-disabled="true"` |

Sin `active-icon`, uno activo se ve igual que en reposo: póngale un color con `paper-icon-button[active]`.

## Accesibilidad

Es un botón: se pone `role="button"` y `tabindex="0"`, salvo que ya traiga otros. Un dibujo no dice nada a quien no lo ve, así que hace falta `alt` o `aria-label`; si están los dos, manda `aria-label`.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al botón, si no está deshabilitado |
| Intro | Lo pulsa al bajar la tecla |
| Espacio | Lo pulsa al soltarla; mientras, queda pulsado |

- **Tamaño.** Los 40 px se pueden pulsar enteros. El ligero mide 24: déjele sitio alrededor o hágalo mayor.
- **Foco.** Lo marca la onda, también con `noink`. Con los colores forzados del sistema, un contorno.
- **Movimiento.** Si la persona pide menos movimiento, la onda no crece: aparece y se desvanece.
- **Ligero.** El nombre y `disabled` van en el `<button>`.

## Encaja con

- `paper-item`: al final de una fila cabe, queda centrado y no la selecciona. <!-- prueba: botón de icono al final de una fila: cabe, va centrado y no la selecciona -->
- `paper-menu-button`: hace de disparador, también dentro de una fila. <!-- prueba: de un menú en una fila rota el disparador; su contenido no se toca -->
- `paper-tooltip`: dentro de él se ve y no le cambia el tamaño. <!-- prueba: un rótulo puesto dentro de cualquier pieza se ve y no cambia su tamaño -->
- `paper-toolbar`, `paper-input` y `app-toolbar`: en la barra o dentro del campo, su rótulo se ve. <!-- prueba: un rótulo hermano se ve también en barra, sufijo, disparador, filas, pestañas y páginas -->
- `paper-badge`: la insignia se coloca en su esquina, puesta dentro o al lado. <!-- prueba: una insignia se coloca en la esquina de su pieza, también donde antes no se veía -->
- `app-drawer`: con `drawer-toggle`, abre el cajón sin script. <!-- prueba: app-layout: barra, cabecera y cajón encajan con las demás piezas -->
- `paper-checkbox`, `paper-button` y `paper-toggle-button`: en la misma línea de texto, a la misma altura. <!-- prueba: en una línea, casillas, opciones, interruptores, botones y esperas van centrados -->

## Dependencias

- `iron-behaviors`: pulsarlo, el teclado, el foco, `active` y `disabled`, y el sitio de los rótulos.
- `iron-icon`: el icono o la imagen.
- `paper-ripple`: la onda.
- `paper-styles`: el contorno del foco con los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-icon-button` 3.0.2. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Los mixins `--paper-icon-button`, `--paper-icon-button-disabled` y `--paper-icon-button-hover` | CSS normal sobre `paper-icon-button`, `paper-icon-button[disabled]` y `paper-icon-button:hover` |
| Un solo icono, que la página cambiaba con un script | `active-icon` para el estado activo |
| `ensureRipple()`, `getRipple()` y `hasRipple()` | La onda es cosa suya: solo se elige su color, o que no la haya con `noink` |
| Al vaciar `alt` quedaba escrito como nombre | Se quita el nombre |
| Un rótulo puesto dentro no se veía | Se ve |

## Limitaciones

- No envía formularios: para eso, `paper-button` con `type="submit"` o el ligero con su `<button>`.
- No tiene `href`. Para ir a otra página es mejor un enlace con un `iron-icon` dentro.
- Los iconos no vienen con él: hay que importar `iron-icons` u otro conjunto.

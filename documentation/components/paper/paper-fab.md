El botón de la acción principal de una pantalla: redondo, del color de acento y con sombra. Lleva un icono, una imagen o unas pocas letras.

## Demostración

```html playground icon label mini disabled noink --paper-fab-background --paper-fab-keyboard-focus-background --paper-fab-disabled-background --paper-fab-disabled-text
<paper-fab icon="add" label="Añadir"></paper-fab>
```

## Cuándo usarlo

Para una sola acción, la que más se hace en esa pantalla: escribir un mensaje, añadir un cliente. Lo normal es que haya uno, y que no se mueva al desplazar la página.

| Si hace falta | Es mejor |
| --- | --- |
| Una acción más entre otras | `paper-button` |
| Un icono en una barra o en una fila | `paper-icon-button` |
| Enseñar que algo está en marcha | `paper-spinner` |

## Uso básico

`label` es su nombre para el lector de pantalla. Los iconos se importan aparte.

```html demo
<paper-fab icon="add" label="Añadir"></paper-fab>

<script type="module">
  import '@peipers/paper-fab';
  import '@peipers/iron-icons';
</script>
```

```js check
const boton = stage.querySelector('paper-fab');
equal(boton.getAttribute('aria-label'), 'Añadir', 'su nombre');
equal(`${boton.offsetWidth} ${boton.elevation}`, '56 1', 'mide 56 px y tiene sombra');
```

## Ejemplos

### Normal, pequeño y con texto

Sin `icon` ni `src`, lo que se lee es `label`.

```html demo
<paper-fab icon="create" label="Escribir"></paper-fab>
<paper-fab mini icon="create" label="Escribir"></paper-fab>
<paper-fab label="5"></paper-fab>
<paper-fab icon="create" label="Escribir" disabled></paper-fab>
```

```js check
const botones = [...stage.querySelectorAll('paper-fab')];
equal(botones.map((one) => one.offsetWidth).join(), '56,40,56,56', 'el pequeño mide 40 px');
equal(botones[2].shadowRoot.querySelector('[part=label]').textContent, '5', 'el texto');
```

### Fijo en una esquina

Su sitio lo pone la página. Aquí, dentro de una caja; en una pantalla entera, `position: fixed`.

```html demo
<style>
  .pantalla { position: relative; height: 200px; background: #fff; }
  .pantalla paper-fab { position: absolute; right: 16px; bottom: 16px; }
</style>

<div class="pantalla">
  <paper-listbox aria-label="Personas">
    <paper-item>Ana Mora</paper-item>
    <paper-item>Luis Pérez</paper-item>
  </paper-listbox>
  <paper-fab icon="add" label="Añadir una persona"></paper-fab>
</div>
```

```js check
const caja = stage.querySelector('.pantalla').getBoundingClientRect();
const boton = stage.querySelector('paper-fab').getBoundingClientRect();
equal(Math.round(caja.right - boton.right), 16, 'a 16 px del borde');
```

### Con un rótulo al pasar por encima

```html demo
<paper-fab icon="add" label="Añadir">
  <paper-tooltip position="right">Añadir un cliente</paper-tooltip>
</paper-fab>
```

```js check
equal(stage.querySelector('paper-tooltip').target, stage.querySelector('paper-fab'), 'el rótulo es del botón');
```

## Anatomía

```html anatomy x3
<paper-fab icon="add" label="Añadir"></paper-fab>
```

1. **Superficie** (`:host`, izquierda): un círculo de 56 px, o de 40 con `mini`, del color de acento.
2. **Icono** (`iron-icon`, arriba): de 24 px, en el centro. Sin icono, en su sitio va el texto.
3. **Sombra** (`:host`, abajo): siempre la hay, salvo deshabilitado. Pulsado o activo es mayor.

## Estructura interna

```html structure
<iron-icon part="icon"></iron-icon>
<slot></slot>
<!-- desde la primera vez que recibe el foco o se pulsa -->
<paper-ripple aria-hidden="true"></paper-ripple>
```

Con `icon` o `src` hay un `iron-icon`; si no, un `<span part="label">` con el texto. El `<slot>` es solo para un `paper-tooltip` o un `paper-badge`: otra cosa que se ponga dentro no se ve.

## Estilos internos

Es un círculo que centra lo que lleva:

<!-- css :host { display, align-items, justify-content, width, height, padding, border-radius, background, color } -->

<!-- css :host([mini]) -->

El texto que no cabe se corta:

<!-- css span -->

Con el foco del teclado cambia de fondo, y deshabilitado se queda en gris:

<!-- css :host(.keyboard-focus) -->

<!-- css :host([disabled]) -->

La sombra sale del atributo `elevation`, que el botón se pone solo: 1 en reposo, 3 con el foco del teclado, 4 pulsado o activo y 0 deshabilitado.

## Personalización

Los colores tienen variables. El resto, CSS normal sobre `paper-fab`.

```html demo
<style>
  .indigo {
    --paper-fab-background: #3f51b5;
    --paper-fab-keyboard-focus-background: #1a237e;
  }
</style>

<paper-fab class="indigo" icon="add" label="Añadir"></paper-fab>
```

```js check
equal(getComputedStyle(stage.querySelector('paper-fab')).backgroundColor, 'rgb(63, 81, 181)', 'su color');
```

> Use las variables en lugar de `background`. Un fondo puesto directamente gana también al del foco y al de deshabilitado, y esos estados dejarían de verse.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | La sombra 1 | `elevation` | Botón, con su nombre |
| Con el foco del teclado | El tabulador | El fondo más oscuro y la sombra 3 | `focused`; `focused-changed` | Botón, con su nombre |
| Pulsado | El puntero o Espacio, mientras dura | La onda y la sombra 4 | `pressed` | Nada nuevo |
| Activo | Cada pulsación, con `toggles` | La sombra 4 | `active`; `active-changed` y `change` | `aria-pressed="true"` |
| Deshabilitado | `disabled` | Gris y sin sombra | `disabled`; `disabled-changed` | `aria-disabled="true"` |

## Accesibilidad

Es un botón: se pone `role="button"` y `tabindex="0"`, salvo que ya traiga otros. Con icono, `label` no se lee en la pantalla, pero hace falta: es lo único que lo nombra.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al botón, si no está deshabilitado |
| Intro | Lo pulsa al bajar la tecla |
| Espacio | Lo pulsa al soltarla; mientras, queda pulsado |

- **Foco.** El fondo cambia a `#880e4f`, y en el tema oscuro, a `#f8bbd0`. Con los colores forzados del sistema, un contorno.
- **Contraste.** Blanco sobre el rosa de serie, `#ff4081`, da 3,3 a 1: basta para un icono, pero no para un texto pequeño. Si lleva letras, póngale un fondo más oscuro. En el tema oscuro es negro sobre un rosa claro, 6,9 a 1.
- **Movimiento.** Si la persona pide menos movimiento, la onda no crece: tiñe el botón y se desvanece.

## Encaja con

- `paper-item`: el pequeño, al final de una fila, cabe, queda centrado y no la selecciona. <!-- prueba: botón flotante mini al final de una fila: cabe, va centrado y no la selecciona -->
- `paper-tooltip`: dentro de él se ve y no le cambia el tamaño. <!-- prueba: un rótulo puesto dentro de cualquier pieza se ve y no cambia su tamaño -->
- `paper-app-bar`: en `slot="fab"`, la barra le hace sitio aunque llegue después. <!-- prueba: sin botón flotante, las acciones llegan hasta el margen de la barra -->

## Dependencias

- `iron-behaviors`: el sitio de los rótulos y las insignias.
- `iron-icon`: el icono o la imagen.
- `paper-behaviors`: pulsarlo, el teclado, el foco, la onda y la sombra.
- `paper-styles`: las sombras y los ajustes para los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-fab` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Los mixins `--paper-fab`, `--paper-fab-mini` y `--paper-fab-disabled` | CSS normal sobre `paper-fab`, `paper-fab[mini]` y `paper-fab[disabled]` |
| Los mixins `--paper-fab-iron-icon` y `--paper-fab-label` | Las partes `icon` y `label` |
| Al vaciar `label` quedaba escrito como nombre | Se quita el nombre |
| Un rótulo puesto dentro no se veía | Se ve |

## Limitaciones

- No se coloca solo en la pantalla: su sitio lo pone la página.
- El texto es para una o dos letras; lo que no cabe se corta con puntos.
- No envía formularios: para eso, `paper-button` con `type="submit"`.

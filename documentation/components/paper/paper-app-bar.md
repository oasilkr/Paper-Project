Una barra con las acciones de la página o de lo que está elegido. Va de lado a lado, arriba o abajo, o flota sobre el contenido. Las acciones que no caben pasan solas a un menú.

## Demostración

```html playground vibrant no-elevation variant=floating position=bottom --paper-app-bar-height --paper-app-bar-background-color --paper-app-bar-color --paper-app-bar-vibrant-background-color --paper-app-bar-vibrant-color
<paper-app-bar aria-label="Mensaje">
  <paper-icon-button slot="leading" icon="arrow-back" aria-label="Volver">
  </paper-icon-button>
  <span>Mensaje</span>
  <paper-icon-button slot="actions" icon="reply" overflow-label="Responder"
    aria-label="Responder"></paper-icon-button>
  <paper-icon-button slot="actions" icon="archive" overflow-label="Archivar"
    aria-label="Archivar"></paper-icon-button>
  <paper-icon-button slot="actions" icon="delete" overflow-label="Borrar"
    aria-label="Borrar"></paper-icon-button>
</paper-app-bar>
```

## Cuándo usarlo

Para las acciones de lo que se tiene delante: un mensaje, una foto, las filas elegidas de una lista.

| Si hace falta | Es mejor |
| --- | --- |
| La cabecera de la aplicación, que se encoge al bajar | `app-header` con `app-toolbar` |
| Ir de una sección a otra | `paper-navigation-bar` |
| Una sola acción, la principal | `paper-fab` |
| Una barra sencilla, sin menú | `paper-toolbar` |

## Uso básico

`leading` es lo de delante; `actions`, las acciones, de más a menos importante. Lo que no lleva `slot` ocupa el centro.

```html demo
<paper-app-bar aria-label="Informe">
  <paper-icon-button slot="leading" icon="menu" aria-label="Menú"></paper-icon-button>
  <span>Informe de abril</span>
  <paper-icon-button slot="actions" icon="star" aria-label="Destacar">
  </paper-icon-button>
  <paper-icon-button slot="actions" icon="print" aria-label="Imprimir">
  </paper-icon-button>
</paper-app-bar>

<script type="module">
  import '@peipers/paper-app-bar';
  import '@peipers/paper-icon-button';
  import '@peipers/iron-icons';
</script>
```

```js check
const barra = stage.querySelector('paper-app-bar');
await settle(barra);
equal(barra.getAttribute('role'), 'toolbar', 'es una barra de herramientas');
equal(barra.offsetHeight, 64, 'el alto');
```

## Ejemplos

### Acciones que no caben

Una acción con `overflow-label` pasa al menú cuando falta sitio, empezando por la última. El texto es el que se lee allí. Las que no lo llevan no se esconden nunca.

```html demo
<div style="max-width: 240px">
  <paper-app-bar aria-label="Foto">
    <span>Puerto</span>
    <paper-icon-button slot="actions" icon="favorite" aria-label="Me gusta">
    </paper-icon-button>
    <paper-icon-button slot="actions" icon="print" overflow-label="Imprimir"
      aria-label="Imprimir"></paper-icon-button>
    <paper-icon-button slot="actions" icon="archive" overflow-label="Archivar"
      aria-label="Archivar"></paper-icon-button>
    <paper-icon-button id="borrar" slot="actions" icon="delete"
      overflow-label="Borrar" aria-label="Borrar"></paper-icon-button>
  </paper-app-bar>
</div>
<paper-toast id="borrada" text="Foto borrada"></paper-toast>

<script type="module">
  document.getElementById('borrar').addEventListener('click', () => {
    document.getElementById('borrada').open();
  });
</script>
```

```js check
const barra = stage.querySelector('paper-app-bar');
await until(() => barra.querySelector('[data-overflowed]'), 'hay escondidas');
equal(barra.querySelector('[aria-label="Me gusta"]').hasAttribute('data-overflowed'), false, 'sin overflow-label, a la vista');
const filas = [...barra.shadowRoot.querySelectorAll('paper-item')];
equal(filas.at(-1).textContent, 'Borrar', 'la última acción, al final');
filas.at(-1).click();
const aviso = stage.querySelector('paper-toast');
await until(() => aviso.opened, 'elegirla pulsa la acción');
aviso.close();
```

### Flotante

Con `variant="floating"` mide lo que su contenido. Con `fixed` se queda pegada a la ventana, arriba o abajo según `position`.

```html demo
<paper-app-bar variant="floating" aria-label="Lista de la compra">
  <paper-icon-button slot="actions" icon="undo" aria-label="Deshacer">
  </paper-icon-button>
  <paper-icon-button slot="actions" icon="redo" aria-label="Rehacer">
  </paper-icon-button>
  <paper-fab slot="fab" mini icon="add" aria-label="Añadir"></paper-fab>
</paper-app-bar>
```

```js check
const barra = stage.querySelector('paper-app-bar');
await settle(barra);
equal(barra.offsetWidth < 250, true, 'no ocupa todo el ancho');
```

### Un modo temporal

`vibrant` la pinta del color principal. Sirve para avisar de que algo ha cambiado, como al elegir filas.

```html demo
<paper-app-bar id="elegidos" vibrant aria-label="Elegidos">
  <paper-icon-button slot="leading" icon="close" aria-label="Quitar la selección">
  </paper-icon-button>
  <span></span>
  <paper-icon-button slot="actions" icon="delete" aria-label="Borrar">
  </paper-icon-button>
</paper-app-bar>
<paper-listbox id="correos" multi aria-label="Correos">
  <paper-item checkbox>Factura de enero</paper-item>
  <paper-item checkbox>Reunión del lunes</paper-item>
  <paper-item checkbox>Fotos del viaje</paper-item>
</paper-listbox>

<script type="module">
  const barra = document.getElementById('elegidos');
  const lista = document.getElementById('correos');
  const contar = () => {
    const cuantos = lista.selectedItems.length;
    barra.vibrant = cuantos > 0;
    barra.querySelector('span').textContent = cuantos ? `${cuantos} elegidos` : 'Correos';
  };
  lista.addEventListener('selected-items-changed', contar);
  barra.querySelector('[slot=leading]').addEventListener('click', () => {
    lista.selectedValues = [];
  });
  contar();
</script>
```

```js check
const barra = stage.querySelector('paper-app-bar');
const filas = stage.querySelectorAll('paper-item');
await until(() => barra.textContent.includes('Correos'), 'nada elegido');
filas[0].click();
filas[2].click();
await until(() => barra.vibrant && barra.textContent.includes('2 elegidos'), 'dos');
barra.querySelector('[slot=leading]').click();
await until(() => !barra.vibrant, 'ninguno');
```

## Anatomía

```html anatomy
<paper-app-bar aria-label="Carta" style="width: 250px">
  <paper-icon-button slot="leading" icon="arrow-back" aria-label="Volver">
  </paper-icon-button>
  <span>Carta</span>
  <paper-icon-button slot="actions" icon="reply" overflow-label="Responder"
    aria-label="Responder"></paper-icon-button>
  <paper-icon-button slot="actions" icon="archive" overflow-label="Archivar"
    aria-label="Archivar"></paper-icon-button>
  <paper-icon-button slot="actions" icon="delete" overflow-label="Borrar"
    aria-label="Borrar"></paper-icon-button>
</paper-app-bar>
```

1. **Lo de delante** (`[slot="leading"]`, izquierda): volver, cerrar o el menú.
2. **Titular** (`span`, arriba): lo que no lleva `slot`. Ocupa el sitio que sobra.
3. **Acción** (`[slot="actions"]`, abajo): los botones, de más a menos importante.
4. **Más acciones** (`::part(overflow)`, derecha): el menú de las que no caben.

Detrás de todo va el botón de `slot="fab"`, si lo hay.

## Estructura interna

```html structure
<div id="bar" part="bar">
  <slot name="leading"></slot>
  <div id="main"><slot></slot></div>
  <div id="actions">
    <slot name="actions"></slot>
    <paper-menu-button id="more" part="overflow">
      <paper-icon-button slot="dropdown-trigger" aria-label="…"></paper-icon-button>
      <paper-listbox slot="dropdown-content" aria-label="…">
        <!-- una por acción que no cabe -->
        <paper-item></paper-item>
      </paper-listbox>
    </paper-menu-button>
  </div>
  <div id="fab"><slot name="fab"></slot></div>
</div>
```

La acción escondida sigue en la página con el atributo `data-overflowed`, y su fila del menú la pulsa.

## Estilos internos

<!-- css #bar -->

## Personalización

```html demo
<style>
  .bosque {
    --paper-app-bar-background-color: #1b5e20;
    --paper-app-bar-color: #ffffff;
    --paper-app-bar-height: 56px;
  }
</style>

<paper-app-bar class="bosque" aria-label="Rutas">
  <span>Rutas del bosque</span>
  <paper-icon-button slot="actions" icon="search" aria-label="Buscar">
  </paper-icon-button>
</paper-app-bar>
```

```js check
const barra = stage.querySelector('paper-app-bar');
equal(barra.offsetHeight, 56, 'el alto');
equal(getComputedStyle(barra).color, 'rgb(255, 255, 255)', 'el color');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Normal | Nada | El fondo de la página y una raya | — | «Barra de herramientas» y su nombre |
| Vibrante | `vibrant` | El color principal de fondo | `vibrant` | Nada |
| Con acciones escondidas | Que no quepan | El botón de más acciones | `overflow-changed` | El botón, con `more-label` |

## Accesibilidad

- **Papel.** Es `toolbar`. Póngale `aria-label`, sobre todo si hay más de una.
- **Botones.** Uno de solo icono necesita su `aria-label`. `overflow-label` es para el menú y no lo sustituye.
- **Menú.** El botón se llama «Más acciones». `more-label` lo cambia. Una acción deshabilitada lo está también en el menú.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Pasa por cada botón a la vista |
| Intro y Espacio | Pulsan el botón, o abren el menú |
| Flechas arriba y abajo | En el menú, van de una acción a otra |
| Escape | Cierra el menú |

## Encaja con

- `paper-dialog`: una acción no lo cierra, y la que no cabe va al menú. <!-- prueba: paper-app-bar en un diálogo: una acción no cierra el diálogo; la que no cabe va al menú -->
- `paper-fab`: en `slot="fab"`, detrás de las acciones. <!-- prueba: acoplada: a todo el ancho, esquinas rectas, role toolbar y huecos en orden -->
- `paper-icon-button`: si cambia su `disabled` o su texto, el menú le sigue. <!-- prueba: una acción del menú sigue a la suya: si se deshabilita, se habilita, cambia de texto o se va -->

## Dependencias

- `iron-icon`: dibujar el icono del menú.
- `iron-icons`: la forma de definir ese icono.
- `paper-icon-button`: el botón de más acciones.
- `paper-item`: las acciones del menú.
- `paper-listbox`: la lista del menú.
- `paper-menu-button`: abrir y colocar el menú.
- `paper-styles`: la letra y el borde con los colores forzados del sistema.

## Limitaciones

- Con `fixed` tapa lo que haya debajo: deje un margen de su alto en la página.
- El titular guarda su sitio hasta media barra. Uno más largo pasa de renglón.
- Las flechas no van de un botón a otro: cada uno es una parada del tabulador.

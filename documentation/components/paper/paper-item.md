Una fila de una lista. Puede llevar un icono, dos o tres líneas de texto y botones; ser un enlace, y deslizarse para cerrarla.

## Demostración

```html playground elevation=0|1|2|3|4|5 checkbox swipe dismissible disabled --paper-item-min-height --paper-item-selected-weight --paper-item-disabled-color
<paper-listbox aria-label="Correo" selected="0">
  <paper-item>Recibidos</paper-item>
</paper-listbox>
```

## Cuándo usarlo

Dentro de un `paper-listbox`, un `paper-menu` o un `paper-dropdown-menu`. Hay tres piezas:

| Pieza | Para qué |
| --- | --- |
| `paper-item` | Una fila |
| `paper-icon-item` | Una fila que guarda el sitio del icono aunque no lo tenga, para alinear los textos |
| `paper-item-body` | El texto en dos o tres líneas |

Si solo se lee y no se pulsa, basta con un `<ul>`.

## Uso básico

```html demo
<paper-listbox aria-label="Carpetas" selected="0">
  <paper-item>Recibidos</paper-item>
  <paper-item>Enviados</paper-item>
  <paper-item disabled>Archivados</paper-item>
</paper-listbox>

<script type="module">
  import '@peipers/paper-item';
  import '@peipers/paper-listbox';
</script>
```

```js check
const [recibidos, enviados] = stage.querySelectorAll('paper-item');
equal(recibidos.offsetHeight, 48, 'el alto');
enviados.click();
await until(() => enviados.classList.contains('iron-selected'), 'elegida');
```

## Ejemplos

### Con icono, dos líneas y una acción

```html demo
<paper-listbox aria-label="Contactos">
  <paper-icon-item>
    <paper-avatar slot="item-icon" name="Ana Mora" aria-hidden="true"></paper-avatar>
    <paper-item-body two-line>
      <div>Ana Mora</div>
      <div secondary>ana@example.com</div>
    </paper-item-body>
    <paper-icon-button slot="item-action" icon="mail" alt="Escribir a Ana">
    </paper-icon-button>
  </paper-icon-item>
  <paper-icon-item>
    <paper-item-body two-line>
      <div>Luis Pérez</div>
      <div secondary>Sin foto: el texto sigue alineado</div>
    </paper-item-body>
  </paper-icon-item>
</paper-listbox>
```

```js check
const textos = [...stage.querySelectorAll('paper-item-body')];
const [uno, dos] = textos.map((one) => Math.round(one.getBoundingClientRect().left));
equal(uno, dos, 'alineados');
equal(stage.querySelector('paper-icon-item').offsetHeight, 72, 'el alto de dos líneas');
```

### Que sea un enlace

Con `href` se abre en otra pestaña y se copia su dirección, como cualquier enlace. Fuera de una lista le corresponde `role="link"`.

```html demo
<paper-item role="link" href="#uso-basico">Ir a «Uso básico»</paper-item>
```

```js check
const enlace = stage.querySelector('paper-item').shadowRoot.querySelector('a');
equal(enlace.getAttribute('href'), '#uso-basico', 'un enlace de verdad');
```

### Que se pueda cerrar

Con `dismissible` se arrastra a un lado, o se pulsa Supr con el foco en ella. La fila no se borra: se oculta, y la página puede devolverla.

```html demo
<paper-listbox id="avisos" aria-label="Avisos">
  <paper-item dismissible>Pago recibido</paper-item>
  <paper-item dismissible>
    Envío en camino
    <paper-icon-button slot="item-action" dismiss icon="close" alt="Cerrar">
    </paper-icon-button>
  </paper-item>
</paper-listbox>
<paper-button id="deshacer" disabled>Deshacer</paper-button>

<script type="module">
  const deshacer = document.getElementById('deshacer');
  let cerrada;
  document.getElementById('avisos').addEventListener('paper-item-dismissed', (event) => {
    cerrada = event.target;
    deshacer.disabled = false;
  });
  deshacer.addEventListener('click', () => {
    cerrada.dismissed = false;
    deshacer.disabled = true;
  });
</script>
```

```js check
const envio = stage.querySelectorAll('paper-item')[1];
stage.querySelector('paper-icon-button').click();
await until(() => envio.dismissed, 'se cierra');
await until(() => !stage.querySelector('paper-button').disabled, 'se puede deshacer');
stage.querySelector('paper-button').click();
equal(envio.dismissed, false, 'vuelve');
```

### Con las acciones escondidas

Con `swipe`, las acciones salen al arrastrar la fila, o al llegar a ellas con las flechas.

```html demo
<paper-listbox aria-label="Mensajes">
  <paper-item swipe>
    Reunión del lunes
    <paper-icon-button slot="item-action" icon="archive" alt="Archivar">
    </paper-icon-button>
    <paper-icon-button slot="item-action" icon="delete" alt="Borrar"></paper-icon-button>
  </paper-item>
</paper-listbox>
<paper-button id="descubrir">Descubrir</paper-button>

<script type="module">
  document.getElementById('descubrir').addEventListener('click', () => {
    document.querySelector('paper-item[swipe]').openSwipe('end');
  });
</script>
```

```js check
const fila = stage.querySelector('paper-item');
equal(fila.swiped, null, 'escondidas');
equal(fila.openSwipe('end'), true, 'se descubren');
equal(fila.swiped, 'end', 'las del final');
fila.closeSwipe();
equal(fila.swiped, null, 'y se esconden');
```

### Elevadas

Se separan solas de las demás.

```html demo
<paper-listbox aria-label="Planes" selected="0">
  <paper-item elevation="1">Básico</paper-item>
  <paper-item elevation="1">Completo</paper-item>
</paper-listbox>
```

```js check
const [basico] = stage.querySelectorAll('paper-item');
equal(getComputedStyle(basico).boxShadow !== 'none', true, 'con sombra');
equal(getComputedStyle(basico).borderTopLeftRadius, '2px', 'y sus esquinas');
```

## Anatomía

```html anatomy
<paper-listbox aria-label="Contactos" style="width: 240px">
  <paper-icon-item checkbox class="iron-selected">
    <iron-icon slot="item-icon" icon="mail"></iron-icon>
    <span>Correo</span>
    <paper-icon-button slot="item-action" icon="delete" alt="Borrar"></paper-icon-button>
  </paper-icon-item>
</paper-listbox>
```

1. **Fila** (`paper-icon-item`, izquierda): de 48 px de alto como poco, con 16 a los lados.
2. **Icono** (`::part(content-icon)`, arriba): una columna de 56 px.
3. **Texto** (`span`, abajo): lo que no lleva `slot`.
4. **Acciones** (`::part(content-action)`, arriba): al final, y se pulsan aparte.
5. **Casilla** (`::part(checkbox)`, derecha): con `checkbox`. Solo muestra si está elegida.

## Estructura interna

```html structure paper-item
<div class="surface" part="surface">
  <div class="content-icon" part="content-icon"><slot name="item-icon"></slot></div>
  <slot></slot>
  <!-- con href, aquí va <a id="link"> -->
  <div class="content-action" part="content-action"><slot name="item-action"></slot></div>
  <!-- con checkbox, aquí va <paper-checkbox part="checkbox"> -->
</div>
```

`paper-icon-item` es igual. Sin icono ni acciones, sus columnas no ocupan; en `paper-icon-item`, la del icono sí.

## Estilos internos

<!-- css paper-item :host(.iron-selected) -->

<!-- css paper-item :host(:focus)::before -->

<!-- css paper-item .content-icon -->

## Personalización

El color de la elegida y el cursor se ponen con CSS normal.

```html demo
<style>
  .bajas { --paper-item-min-height: 32px; --paper-item-selected-weight: 500; }
  .bajas .iron-selected { background: #e8eaf6; }
</style>

<paper-listbox class="bajas" aria-label="Tamaño" selected="1">
  <paper-item>Pequeño</paper-item>
  <paper-item>Mediano</paper-item>
</paper-listbox>
```

```js check
const mediano = stage.querySelectorAll('paper-item')[1];
await until(() => mediano.classList.contains('iron-selected'), 'elegida');
equal(mediano.offsetHeight, 32, 'el alto');
equal(getComputedStyle(mediano).backgroundColor, 'rgb(232, 234, 246)', 'el fondo');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | Texto normal | — | Su texto |
| Con el foco | Tabulador, flechas o pulsarla | Un velo gris | `focused` | Su texto |
| Elegida | La lista | En negrita | La clase `iron-selected` | Como elegida |
| Descubierta | Arrastrarla, `openSwipe()` o el foco en una acción, con `swipe` | Se corre y salen las acciones | `swiped` | La acción que toma el foco |
| Cerrada | Arrastrarla, Supr o un botón con `dismiss` | Sale y su hueco se cierra | `dismissed`, `paper-item-dismiss`, `paper-item-dismissed` | El foco pasa a la de al lado |
| Deshabilitada | `disabled` | En gris | `disabled` | Como deshabilitada |

## Accesibilidad

- **Papel.** Es una `option`: tiene que ir en una lista. Suelta, póngale `role="button"` o `role="link"`.
- **Acciones.** Su nombre tiene que decir de qué fila son: «Borrar Recibidos», no «Borrar».
- **Casilla.** Con `checkbox` no hay dos controles: el único es la fila.
- **Deslizar.** Todo lo que se hace arrastrando se puede hacer con el teclado.
- **Movimiento.** Si la persona pide menos movimiento, la fila se cierra sin animación.

| Tecla | Qué hace |
| --- | --- |
| Intro y Espacio | La pulsan |
| Supr y Retroceso | La cierran, con `dismissible` |
| Escape | Esconde las acciones descubiertas |

Las flechas son de la lista: véase `paper-listbox`.

## Encaja con

- `paper-avatar` y `paper-badge`: en `item-icon`, a su tamaño y con la insignia en su esquina. <!-- prueba: paper-avatar en una fila con insignia, y en una tarjeta -->
- `paper-checkbox`, `paper-toggle-button` y otros controles: al inicio no eligen la fila, y los textos siguen alineados. <!-- prueba: al inicio de una fila los controles no la seleccionan y los textos quedan alineados -->
- `paper-slider` y `paper-toggle-button`: arrastrarlos no desliza la fila. <!-- prueba: arrastrar un deslizador o un interruptor no desliza la fila que lo contiene -->
- `iron-collapse`: un botón de la fila lo abre y lo cierra sin elegirla. <!-- prueba: un botón al final de una fila pliega y despliega sin seleccionarla -->
- `paper-tooltip`: dentro de una acción no es otra parada del teclado. <!-- prueba: un rótulo dentro de una acción no es otra parada, ni convierte un icono en acción -->

## Dependencias

- `iron-behaviors`: pulsarla, el foco, el enlace, las acciones y quién la desliza.
- `paper-checkbox`: la casilla.
- `paper-styles`: la letra, las sombras y los ajustes para los colores forzados del sistema.

## Diferencias con Polymer

Se ve como `@polymer/paper-item` 3.0.1. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Los mixins `--paper-item`, `--paper-item-selected`, `--paper-item-disabled` y `--paper-item-focused` | CSS normal sobre `paper-item`, con `.iron-selected`, `[disabled]` y `:focus` |
| El mixin `--paper-item-icon` | La parte `content-icon` |
| El icono, solo en `paper-icon-item` | También en `paper-item` |
| Para que fuera un enlace se envolvía en un `<a>` | `href` |
| Sin acciones, casilla, sombra ni deslizar | `item-action`, `checkbox`, `elevation`, `swipe` y `dismissible` |
| El cursor normal | La mano. Se quita con `cursor: default` |

## Limitaciones

- Cerrarla no la quita de la página ni borra sus datos: eso lo hace la página al oír `paper-item-dismissed`.
- En las que se deslizan no se puede seleccionar el texto con el puntero.
- El texto suelto no se corta: para que acabe en puntos suspensivos, métalo en un `paper-item-body`.

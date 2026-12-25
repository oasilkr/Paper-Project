De dos a cinco opciones cortas pegadas en una sola pieza. Se elige una, o varias.

## Demostración

```html playground multi disabled --paper-segmented-button-height --paper-segmented-button-border-color --paper-segment-color --paper-segment-selected-color --paper-segment-selected-background
<paper-segmented-button aria-label="Vista" selected="semana">
  <paper-segment value="dia">Día</paper-segment>
  <paper-segment value="semana">Semana</paper-segment>
  <paper-segment value="mes">Mes</paper-segment>
</paper-segmented-button>
```

## Cuándo usarlo

Para cambiar cómo se ve algo, o elegir entre pocas opciones de una o dos palabras.

| Si hace falta | Es mejor |
| --- | --- |
| Más de cinco opciones | `paper-dropdown-menu` |
| Opciones largas, o que haya que explicar | `paper-radio-group` |
| Pasar de una vista a otra distinta | `paper-tabs` |
| Hacer algo al pulsar | `paper-button` |

## Uso básico

`selected` es el `value` de la elegida.

```html demo
<paper-segmented-button id="vista" aria-label="Vista del mapa" selected="mapa">
  <paper-segment value="mapa">Mapa</paper-segment>
  <paper-segment value="satelite">Satélite</paper-segment>
</paper-segmented-button>
<p id="vista-elegida">Vista: mapa</p>

<script type="module">
  import '@peipers/paper-segmented-button';

  const vista = document.getElementById('vista');
  vista.addEventListener('iron-select', () => {
    document.getElementById('vista-elegida').textContent = `Vista: ${vista.selected}`;
  });
</script>
```

```js check
stage.querySelectorAll('paper-segment')[1].click();
await until(() => stage.querySelector('p').textContent === 'Vista: satelite', 'la otra');
```

## Ejemplos

### Varias a la vez

Con `multi`, cada pulsación pone o quita.

```html demo
<paper-segmented-button id="formato" aria-label="Formato" multi>
  <paper-segment value="negrita">Negrita</paper-segment>
  <paper-segment value="cursiva">Cursiva</paper-segment>
  <paper-segment value="subrayado">Subrayado</paper-segment>
</paper-segmented-button>

<script type="module">
  document.getElementById('formato').selectedValues = ['negrita'];
</script>
```

```js check
const formato = stage.querySelector('paper-segmented-button');
await until(() => formato.selectedItems.length === 1, 'una de entrada');
stage.querySelectorAll('paper-segment')[2].click();
equal(formato.selectedValues.join(), 'negrita,subrayado', 'y otra más');
```

### Con iconos

Elegida, el icono deja su sitio a la marca.

```html demo
<paper-segmented-button aria-label="Orden" selected="lista">
  <paper-segment value="lista" icon="view-list">Lista</paper-segment>
  <paper-segment value="cuadros" icon="view-module">Cuadros</paper-segment>
</paper-segmented-button>
```

```js check
const [lista] = stage.querySelectorAll('paper-segment');
const icono = () => lista.shadowRoot.querySelector('[part=icon]').icon;
await until(() => icono() === 'paper-segment:check', 'la marca');
stage.querySelectorAll('paper-segment')[1].click();
await until(() => icono() === 'view-list', 'su icono');
```

### En un formulario

Con `name` envía el `value` elegido.

```html demo
<form id="reserva">
  <paper-segmented-button name="turno" aria-label="Turno" selected="tarde">
    <paper-segment value="manana">Mañana</paper-segment>
    <paper-segment value="tarde">Tarde</paper-segment>
  </paper-segmented-button>
</form>
```

```js check
await settle(stage.querySelector('paper-segmented-button'));
equal(new FormData(stage.querySelector('form')).get('turno'), 'tarde', 'lo que se envía');
```

## Anatomía

```html anatomy
<paper-segmented-button aria-label="Vista" selected="dia">
  <paper-segment value="dia">Día</paper-segment>
  <paper-segment value="mes">Mes</paper-segment>
</paper-segmented-button>
```

1. **Grupo** (`:host`, izquierda): de 40 px de alto, con su borde alrededor.
2. **Marca** (`::part(icon)`, arriba): solo en la elegida.
3. **Opción** (`paper-segment:last-child`, derecha): un `paper-segment`, de 48 px de ancho como poco.

## Estructura interna

```html structure
<div id="container" part="container"><slot></slot></div>
```

## Estilos internos

<!-- css :host -->

## Personalización

El alto y los colores de cada opción son de `paper-segment`, y se pueden poner en el grupo.

```html demo
<style>
  .menta {
    --paper-segmented-button-height: 32px;
    --paper-segmented-button-border-color: #00695c;
    --paper-segment-border-color: #00695c;
    --paper-segment-selected-color: #00695c;
  }
</style>

<paper-segmented-button class="menta" aria-label="Talla" selected="m">
  <paper-segment value="s">S</paper-segment>
  <paper-segment value="m">M</paper-segment>
  <paper-segment value="l">L</paper-segment>
</paper-segmented-button>
```

```js check
const [, mediana] = stage.querySelectorAll('paper-segment');
await until(() => mediana.selected, 'elegida');
equal(mediana.offsetHeight, 32, 'el alto');
equal(getComputedStyle(mediana).color, 'rgb(0, 105, 92)', 'el texto');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Sin elegir | Nada | Todas iguales | `selected` vacío | Grupo de opciones |
| Con una elegida | Pulsar, Intro, Espacio o `selected` | Un tinte y la marca | `selected`, `iron-select` | La opción, marcada |
| Con varias | Lo mismo, con `multi` | El tinte en cada una | `selectedValues`, `iron-select`, `iron-deselect` | Las casillas, marcadas |
| Deshabilitado | `disabled` | Más tenue | `disabled` | Deshabilitado |

## Accesibilidad

- **Papel.** Es un `radiogroup`, y cada opción un `radio`. Con `multi`, un `group` de `checkbox`.
- **Nombre.** Póngale `aria-label`: dice qué se está eligiendo.
- **No solo el color.** La elegida lleva una marca, además del tinte.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega a la elegida, o a la primera |
| Flechas | Van a otra opción, sin elegirla |
| Inicio y Fin | Van a la primera y a la última |
| Intro y Espacio | La eligen; con `multi`, también la quitan |

## Encaja con

- `paper-item`: al final de una fila, elegir una opción no elige la fila. <!-- prueba: paper-segmented-button en una fila: elegir una opción no elige la fila ni pelea por el tabindex -->
- `paper-dialog` y `paper-card`: se elige sin cerrarlo, y Escape sigue siendo del diálogo. <!-- prueba: paper-segmented-button en un diálogo y en una tarjeta: se elige y Escape cierra el diálogo -->

## Dependencias

- `iron-behaviors`: enviar su valor en un formulario.
- `iron-menu-behavior`: elegir, el foco y el teclado.
- `iron-selector`: los tipos de TypeScript de la selección.
- `paper-segment`: cada opción.

## Limitaciones

- Las opciones no pasan a otra línea: si no caben, se cortan.
- Con las flechas no se elige, a diferencia de un `paper-radio-group`: hace falta Intro o Espacio.
- No tiene `required`.

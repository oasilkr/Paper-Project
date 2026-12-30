Cada una de las opciones de un `paper-segmented-button`: un texto, un icono si hace falta y una marca cuando está elegida.

## Demostración

```html playground icon disabled noink --paper-segment-color --paper-segment-selected-color --paper-segment-selected-background --paper-segment-border-color
<paper-segmented-button aria-label="Vista" selected="dia">
  <paper-segment value="dia">Día</paper-segment>
  <paper-segment value="mes">Mes</paper-segment>
</paper-segmented-button>
```

## Cuándo usarlo

Solo dentro de un `paper-segmented-button`. Suelto no elige nada: para un botón que se queda pulsado, use `paper-button` con `toggles`.

## Uso básico

```html demo
<paper-segmented-button aria-label="Moneda" selected="crc">
  <paper-segment value="crc">Colones</paper-segment>
  <paper-segment value="usd">Dólares</paper-segment>
</paper-segmented-button>

<script type="module">
  import '@peipers/paper-segment';
  import '@peipers/paper-segmented-button';
</script>
```

```js check
const [colones, dolares] = stage.querySelectorAll('paper-segment');
await until(() => colones.selected, 'la primera');
dolares.click();
await until(() => dolares.getAttribute('aria-checked') === 'true', 'la otra');
```

## Ejemplos

### Solo un icono

Sin texto necesita `aria-label`.

```html demo
<paper-segmented-button aria-label="Alineación" selected="izquierda">
  <paper-segment value="izquierda" icon="editor:format-align-left" aria-label="Izquierda">
  </paper-segment>
  <paper-segment value="centro" icon="editor:format-align-center" aria-label="Centro">
  </paper-segment>
</paper-segmented-button>

<script type="module">
  import '@peipers/iron-icons/editor-icons.js';
</script>
```

```js check
const centro = stage.querySelectorAll('paper-segment')[1];
await settle(centro);
equal(centro.shadowRoot.querySelector('[part=icon]').icon, 'editor:format-align-center', 'el icono');
```

### Una que no se puede elegir

```html demo
<paper-segmented-button aria-label="Envío" selected="normal">
  <paper-segment value="normal">Normal</paper-segment>
  <paper-segment value="urgente" disabled>Urgente</paper-segment>
</paper-segmented-button>
```

```js check
const grupo = stage.querySelector('paper-segmented-button');
stage.querySelectorAll('paper-segment')[1].click();
await wait(30);
equal(grupo.selected, 'normal', 'sigue la primera');
```

## Anatomía

```html anatomy x2
<paper-segment icon="today" selected>Día</paper-segment>
```

1. **Opción** (`:host`, abajo): de 40 px de alto. Elegida, con un tinte.
2. **Marca o icono** (`::part(icon)`, izquierda): de 18 px. Sin elegir y sin `icon`, no está.
3. **Texto** (`::part(label)`, arriba): de 14 px.

## Estructura interna

```html structure
<!-- solo elegida, o con icon -->
<iron-icon part="icon"></iron-icon>
<span id="label" part="label"><slot></slot></span>
```

## Estilos internos

El fondo de la elegida es un tinte de su propio color:

<!-- css :host([selected]) -->

## Personalización

```html demo
<style>
  .fuego { --paper-segment-selected-color: light-dark(#bf360c, #ffab91); }
</style>

<paper-segmented-button class="fuego" aria-label="Potencia" selected="alta">
  <paper-segment value="baja">Baja</paper-segment>
  <paper-segment value="alta">Alta</paper-segment>
</paper-segmented-button>
```

```js check
const alta = stage.querySelectorAll('paper-segment')[1];
await until(() => alta.selected, 'elegida');
equal(getComputedStyle(alta).color, 'rgb(191, 54, 12)', 'el color');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | Solo el texto | — | Opción, sin marcar |
| Elegida | Su grupo | Tinte, color y marca | `selected` | Marcada |
| Con el foco | El teclado | Un contorno de 2 px | `focused` | Su texto |
| Deshabilitada | `disabled` | Más tenue | `disabled` | Deshabilitada |

## Accesibilidad

- **Papel.** Es un `radio`; si su grupo tiene `multi`, un `checkbox`. Se lo pone solo.
- **Nombre.** Su texto. Con solo un icono, `aria-label`.
- **Teclado.** Lo lleva el grupo: véase `paper-segmented-button`.

## Encaja con

- `paper-segmented-button`: la marca sustituye al icono al elegirla. <!-- prueba: la marca sustituye al icono cuando está elegida -->

## Dependencias

- `iron-icon`: el icono y la marca.
- `iron-icons`: el dibujo de la marca.
- `paper-behaviors`: la onda, pulsarla y el foco.
- `paper-styles`: la letra y los ajustes para los colores forzados del sistema.

## Limitaciones

- El texto no pasa a otra línea.
- `selected` lo pone el grupo: para elegir una, cambie el `selected` de él.

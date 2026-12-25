Una pastilla con una o dos palabras: un estado, una etiqueta, un filtro elegido. Puede llevar color, un icono y un botón para quitarla.

## Demostración

```html playground color icon mini selected removable disabled texto --paper-chip-background --paper-chip-color --paper-chip-selected-background
<paper-chip color="#3f51b5">Pendiente</paper-chip>
```

## Cuándo usarlo

Para algo corto que acompaña a otra cosa: el estado de un pedido, los temas de un artículo, los filtros que hay puestos.

| Si hace falta | Es mejor |
| --- | --- |
| Hacer algo al pulsar | `paper-button` |
| Un número en una esquina | `paper-badge` |
| Elegir entre dos o tres opciones | `paper-segmented-button` |

## Uso básico

```html demo
<paper-chip>Costa Rica</paper-chip>
<paper-chip color="#2e7d32">Pagado</paper-chip>
<paper-chip color="#c62828" mini>Vencido</paper-chip>

<script type="module">
  import '@peipers/paper-chip';
</script>
```

```js check
const altos = [...stage.querySelectorAll('paper-chip')].map((one) => one.offsetHeight);
equal(altos.join(), '32,32,20', 'normal y pequeña');
```

## Ejemplos

### El color, según el texto

`colors` da un color a cada texto, sin mirar mayúsculas ni tildes. Así el estado cambia y el color le sigue.

```html demo
<paper-chip id="estado" colors="Pendiente: #3f51b5, Enviado: #ef6c00, Pagado: #2e7d32">
  Pendiente
</paper-chip>
<paper-button id="avanzar">Avanzar</paper-button>

<script type="module">
  const estado = document.getElementById('estado');
  const pasos = ['Pendiente', 'Enviado', 'Pagado'];
  document.getElementById('avanzar').addEventListener('click', () => {
    estado.textContent = pasos[(pasos.indexOf(estado.label) + 1) % pasos.length];
  });
</script>
```

```js check
const estado = stage.querySelector('paper-chip');
equal(estado.effectiveColor, '#3f51b5', 'pendiente');
stage.querySelector('paper-button').click();
await until(() => estado.effectiveColor === '#ef6c00', 'enviado');
```

### Que se pueden quitar

Avisa con `chip-remove` antes de irse. Si se impide con `preventDefault()`, se queda.

```html demo
<div id="filtros">
  <paper-chip removable>Ventas</paper-chip>
  <paper-chip removable>Compras</paper-chip>
  <paper-chip removable>2026</paper-chip>
</div>
<p id="quitado">Nada quitado</p>

<script type="module">
  document.getElementById('filtros').addEventListener('chip-remove', (event) => {
    document.getElementById('quitado').textContent = `Quitado: ${event.detail.label}`;
  });
</script>
```

```js check
const [ventas] = stage.querySelectorAll('paper-chip');
ventas.shadowRoot.querySelector('[part=remove]').click();
equal(ventas.isConnected, false, 'se va');
equal(stage.querySelector('#quitado').textContent, 'Quitado: Ventas', 'y avisa');
```

### Con un icono o un avatar

```html demo
<paper-chip icon="label">Etiqueta</paper-chip>
<paper-chip removable>
  <paper-avatar slot="avatar" name="Ana Mora" size="32" aria-hidden="true"></paper-avatar>
  Ana Mora
</paper-chip>
```

```js check
const [, ana] = stage.querySelectorAll('paper-chip');
equal(ana.label, 'Ana Mora', 'el avatar no cuenta como texto');
```

### Para elegir varias

Dentro de un `iron-selector` se marcan al pulsarlas.

```html demo
<iron-selector multi>
  <paper-chip>Desayuno</paper-chip>
  <paper-chip>Comida</paper-chip>
  <paper-chip>Cena</paper-chip>
</iron-selector>
```

```js check
const cena = stage.querySelectorAll('paper-chip')[2];
cena.click();
await until(() => cena.classList.contains('iron-selected'), 'elegida');
```

## Anatomía

```html anatomy x3
<paper-chip icon="label" removable>Ventas</paper-chip>
```

1. **Pastilla** (`:host`, abajo): de 32 px de alto; 20 con `mini`.
2. **Icono** (`::part(icon)`, izquierda): de 18 px. Elegida, en su lugar va la marca.
3. **Texto** (`::part(label)`, arriba): si no cabe, se corta con puntos.
4. **Quitar** (`::part(remove)`, derecha): un `paper-icon-button`, con `removable`.

## Estructura interna

```html structure
<slot name="avatar"></slot>
<!-- con icon, aquí va <iron-icon class="icon" part="icon"> -->
<iron-icon class="check" icon="paper-chip:check"></iron-icon>
<span class="label" part="label"><slot></slot></span>
<!-- con removable, aquí va <paper-icon-button part="remove"> -->
```

## Estilos internos

<!-- css :host -->

Con color, el fondo es un tinte del suyo, y el texto, el mismo color oscurecido hasta que se lee bien:

<!-- css :host(:state(tinted)) -->

## Personalización

```html demo
<style>
  .oscura { --paper-chip-background: #37474f; --paper-chip-color: #fff; }
  .recta { border-radius: 2px; }
</style>

<paper-chip class="oscura">Otro color</paper-chip>
<paper-chip class="recta">Otra forma</paper-chip>
```

```js check
equal(getComputedStyle(stage.querySelector('.oscura')).backgroundColor, 'rgb(55, 71, 79)', 'el fondo');
equal(getComputedStyle(stage.querySelector('.recta')).borderTopLeftRadius, '2px', 'la forma');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | Gris, o su tinte | `effectiveColor` | Su texto |
| Elegida | `selected`, o un `iron-selector` | Más oscura y con una marca | `selected` | Nada: lo dice la página |
| Quitándose | Su botón, Supr o Retroceso | Sale de la página | `chip-remove` | El foco pasa a la de al lado |
| Deshabilitada | `disabled` | Más tenue | `disabled` | Su botón, deshabilitado |

## Accesibilidad

- **Texto.** Se lee como texto normal, sin papel propio. El color no se anuncia: lo que importa tiene que estar escrito.
- **Contraste.** Con cualquier color, el texto queda a 4,5 a 1 o más sobre su tinte.
- **Elegidas.** Si se usan para elegir, el papel lo pone la página: por ejemplo, `role="listbox"` en el `iron-selector`, y `role="option"` con `aria-selected` en cada una.

Con `removable`, su botón se llama «Quitar» y el texto de la pastilla.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al botón de quitar |
| Intro y Espacio | La quitan |
| Supr y Retroceso | La quitan, con el foco en su botón |

Al quitarla así, el foco pasa a la siguiente; si era la última, a la anterior.

## Encaja con

- `paper-item` y `paper-listbox`: quitarla no elige su fila; en una lista, pulsarla la elige. <!-- prueba: paper-chip: quitarla en una fila no elige la fila; en una lista, pulsarla la elige y quitarla no -->
- `iron-selector`: se ve elegida cuando él la elige. <!-- prueba: icon, avatar y elegida (selected o dentro de un iron-selector) -->

## Dependencias

- `iron-icon`: el icono y la marca.
- `iron-icons`: el dibujo de sus dos iconos.
- `paper-icon-button`: el botón de quitar.
- `paper-styles`: la letra y los ajustes para los colores forzados del sistema.

## Limitaciones

- No se pulsa sola: no recibe el foco ni emite nada al elegirla.
- `remove-label` es «Quitar» en todos los idiomas: cámbielo si la página no está en español.
- Si se quita la única que hay, el foco vuelve al principio de la página: muévalo a donde convenga.

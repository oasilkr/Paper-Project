La onda que sale al pulsar. Se pone dentro de lo que se pulsa y nace justo donde toca el puntero.

## Demostración

```html playground recenters center hold-down noink color initial-opacity opacity-decay-velocity wave-speed
<paper-card style="cursor: pointer">
  <div class="card-content">Pulse la tarjeta</div>
  <paper-ripple color="#3f51b5"></paper-ripple>
</paper-card>
```

## Cuándo usarlo

Para que algo propio de la página responda al pulsarlo: una tarjeta entera, una imagen, una celda.

| Si hace falta | Es mejor |
| --- | --- |
| Un botón | `paper-button` o `paper-icon-button`, que ya la llevan |
| Una fila de una lista | `paper-item` con un `paper-ripple` dentro |

## Uso básico

Cubre a quien la contiene, que tiene que estar posicionado: con `position: relative` basta.

```html demo
<paper-card id="ficha" style="cursor: pointer">
  <div class="card-content">Pulse la tarjeta</div>
  <paper-ripple></paper-ripple>
</paper-card>

<script type="module">
  import '@peipers/paper-ripple';
</script>
```

```js check
const onda = stage.querySelector('paper-ripple');
const tarjeta = stage.querySelector('paper-card');
tarjeta.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
equal(onda.animating, true, 'nace al pulsar');
window.dispatchEvent(new PointerEvent('pointerup'));
await until(() => !onda.animating, 'se desvanece al soltar');
```

## Ejemplos

### En círculo

Con la clase `circle` se recorta en redondo. Con `center` nace siempre en el centro.

```html demo
<style>
  .redondo {
    display: inline-flex; position: relative; padding: 12px; border-radius: 50%;
    cursor: pointer;
  }
</style>

<div class="redondo">
  <iron-icon icon="favorite"></iron-icon>
  <paper-ripple class="circle" center></paper-ripple>
</div>
```

```js check
equal(getComputedStyle(stage.querySelector('paper-ripple')).borderTopLeftRadius, '50%', 'en redondo');
```

### Otro color y otro ritmo

```html demo
<paper-card style="cursor: pointer">
  <div class="card-content">Verde y más lenta</div>
  <paper-ripple color="#1b5e20" wave-speed="0.6"></paper-ripple>
</paper-card>
```

```js check
const onda = stage.querySelector('paper-ripple');
onda.downAction();
const color = getComputedStyle(onda.shadowRoot.querySelector('.wave')).backgroundColor;
equal(color, 'rgb(27, 94, 32)', 'su color');
onda.upAction();
```

### Por código

`simulatedRipple()` lanza una entera desde el centro: sirve para llamar la atención sobre algo.

```html demo
<paper-card><div class="card-content">Tiene un mensaje nuevo</div>
  <paper-ripple id="onda" noink></paper-ripple>
</paper-card>
<p><paper-button id="lanzar" raised>Llamar la atención</paper-button></p>

<script type="module">
  const onda = document.getElementById('onda');
  document.getElementById('lanzar').addEventListener('click', () => {
    onda.simulatedRipple();
  });
</script>
```

```js check
const onda = stage.querySelector('paper-ripple');
stage.querySelector('paper-button').click();
equal(onda.animating, true, 'sale aunque lleve noink');
await until(() => !onda.animating, 'y termina');
```

## Anatomía

A medio crecer, sobre una caja de 200 × 72 px.

```html anatomy x2
<paper-ripple style="position: relative; width: 200px; height: 72px"></paper-ripple>
```

```js anatomy
const onda = document.querySelector('paper-ripple');
const { left, top } = onda.getBoundingClientRect();
onda.downAction({ clientX: left + 60, clientY: top + 36 });
for (const una of onda.shadowRoot.querySelector('.wave').getAnimations()) {
  una.pause();
  una.currentTime = 35;
}
```

1. **Zona** (`:host`, derecha): lo que cubre. Lo de fuera se recorta.
2. **Onda** (`.wave`, arriba): un círculo que crece desde donde se pulsa.

## Estructura interna

En reposo no lleva nada. Al pulsar aparecen un `.background`, el velo que sube mientras la onda se va, y un `.wave` por cada onda.

```html structure
```

## Estilos internos

Se estira hasta los bordes de quien la contiene, y no recibe el puntero:

<!-- css :host -->

<!-- css .wave -->

## Personalización

Toma el color de la letra. `color` le da otro, e `initial-opacity`, más o menos fuerza.

```html demo
<paper-card style="cursor: pointer; color: #bf360c">
  <div class="card-content">Del color de la letra</div>
  <paper-ripple initial-opacity="0.5"></paper-ripple>
</paper-card>
```

```js check
const onda = stage.querySelector('paper-ripple');
onda.downAction();
const { backgroundColor, opacity } = getComputedStyle(onda.shadowRoot.querySelector('.wave'));
equal(`${backgroundColor} ${opacity}`, 'rgb(191, 54, 12) 0.5', 'color y fuerza');
onda.upAction();
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | No se ve | `animating` es `false` | Nada |
| Pulsada | El puntero o Espacio, mientras dura; o `hold-down` | La onda crece y se queda | `animating` | Nada |
| Soltándose | Soltar, o Intro | Se desvanece | `ripple-end` al acabar | Nada |
| Apagada | `noink` | No responde | `noink` | Nada |

## Accesibilidad

- **Es un adorno.** No tiene papel ni nombre, ni recibe el foco. Lo que la contiene tiene que ser un botón o un enlace de verdad para poder usarse con el teclado.
- **Teclado.** Responde a Intro y a Espacio cuando el foco está en quien la contiene. No responde a las combinaciones con Ctrl, Alt o Meta.
- **Movimiento.** Si la persona pide menos movimiento, no crece: tiñe la caja y se desvanece.

## Encaja con

- `paper-button`: lleva una, que solo crea cuando hace falta. <!-- prueba: la onda es un único paper-ripple creado al necesitarlo -->
- `paper-item`: puesta en la fila, no nace al pulsar lo que va en `slot="item-action"`. <!-- prueba: una onda puesta en la fila no nace en la acción -->

## Dependencias

- `iron-behaviors`: saber si se pide menos movimiento, y si lo pulsado es la acción de una fila.

## Diferencias con Polymer

Se ve y se mueve como `@polymer/paper-ripple` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Avisaba con `transitionend` | Avisa con `ripple-end` |
| El color, solo con CSS | También con `color` |
| Una velocidad | Más lenta o más rápida, con `wave-speed` |

## Limitaciones

- Quien la contiene tiene que estar posicionado. Si no, cubre al primero de fuera que lo esté.
- Va encima del contenido, no debajo. No impide pulsarlo.

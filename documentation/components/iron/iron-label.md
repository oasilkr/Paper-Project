Un texto que da nombre a un control y lo pulsa, como `<label>`, y que sirve también para los componentes propios.

## Demostración

```html playground for=interruptor|casilla
<iron-label for="interruptor">Pulse este texto</iron-label>
<paper-toggle-button id="interruptor" aria-label="Interruptor"></paper-toggle-button>
<paper-checkbox id="casilla" aria-label="Casilla"></paper-checkbox>
```

## Cuándo usarlo

Cuando el control no lleva su propio texto: un interruptor solo, una lista de botones de icono, un control hecho por usted.

| Si es | Es mejor |
| --- | --- |
| Un campo de texto o una lista desplegable | Su `label` |
| Una casilla, una opción o un interruptor corrientes | Su texto, dentro de él |
| Solo para el lector de pantalla | `aria-label` |
| Una explicación al pasar por encima | `paper-tooltip` |

## Uso básico

```html demo
<iron-label>Modo avión <paper-toggle-button></paper-toggle-button></iron-label>

<script type="module">
  import '@peipers/iron-label';
  import '@peipers/paper-toggle-button';
</script>
```

```js check
const rotulo = stage.querySelector('iron-label');
const interruptor = stage.querySelector('paper-toggle-button');
await until(() => rotulo.target === interruptor, 'es su destino');
equal(interruptor.getAttribute('aria-labelledby'), rotulo.id, 'le da nombre');
rotulo.click();
await until(() => interruptor.checked, 'y lo pulsa');
interruptor.checked = false;
```

## Ejemplos

### El texto delante

Sin decir nada, el destino es el primer hijo. Si el texto va en su propio elemento, `iron-label-target` dice cuál es.

```html demo
<iron-label>
  <strong>Copia diaria</strong>
  <paper-checkbox iron-label-target></paper-checkbox>
</iron-label>
```

```js check
const casilla = stage.querySelector('paper-checkbox');
stage.querySelector('strong').click();
await until(() => casilla.checked, 'el texto la marca');
```

### Lejos del control

Con `for`, el control puede estar en otro sitio de la página.

```html demo
<paper-card heading="Red">
  <div class="card-content">
    <iron-label for="wifi">Conectarse solo a redes conocidas</iron-label>
  </div>
  <div class="card-actions">
    <paper-toggle-button id="wifi"></paper-toggle-button>
  </div>
</paper-card>
```

```js check
const wifi = stage.querySelector('#wifi');
stage.querySelector('iron-label').click();
await until(() => wifi.checked, 'lo cambia');
```

### En las filas de una lista

```html demo
<paper-listbox aria-label="Avisos" selectable="none">
  <paper-item>
    <iron-label>Sonido <paper-toggle-button></paper-toggle-button></iron-label>
  </paper-item>
  <paper-item>
    <iron-label>Vibración <paper-toggle-button checked></paper-toggle-button></iron-label>
  </paper-item>
</paper-listbox>
```

```js check
const [sonido] = stage.querySelectorAll('paper-toggle-button');
await until(() => sonido.hasAttribute('aria-labelledby'), 'con nombre');
stage.querySelector('iron-label').click();
await until(() => sonido.checked, 'se cambia desde el texto');
sonido.checked = false;
```

## Anatomía

```html anatomy
<iron-label>Avisarme <paper-toggle-button></paper-toggle-button></iron-label>
```

1. **Texto** (`:host`, izquierda): lo que se escriba. Toma la letra y el color de alrededor.
2. **Destino** (`paper-toggle-button`, derecha): el control. Puede estar dentro o en otro sitio.

## Estructura interna

```html structure
<slot></slot>
```

## Estilos internos

<!-- css :host -->

## Personalización

No tiene variables. Se le da estilo como a un `<span>`.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Con destino | Un hijo, o el de `for` | Nada | `target` | El control se llama como el texto |
| Sin destino | No hay ninguno | Nada | `target` es `null` | Solo el texto |
| Pulsado | Un clic en el texto | Lo que cambie el control | Los del control | Lo que anuncie el control |

## Accesibilidad

- **Nombre.** Pone `aria-labelledby` en el destino. Lo quita al cambiar de destino o al irse.
- **Teclado.** No recibe el foco: lo recibe el control.
- **Tamaño.** Hace más grande lo que se puede pulsar, que en un interruptor solo es poco.

## Encaja con

- `paper-toggle-button`: le da nombre. <!-- prueba: nombra al primer hijo y le pone un id propio -->
- `paper-checkbox`: el texto la marca, y pulsarla a ella cuenta una vez. <!-- prueba: pulsar el texto enfoca y pulsa el destino; pulsar el destino, solo una vez -->
- `paper-button`: también desde lejos. <!-- prueba: for: un destino lejano, también si cambia -->
- `paper-listbox` y `paper-item`: en una fila cambia el control, no dos cosas a la vez. <!-- prueba: dentro de una fila de lista: pulsar el texto cambia el interruptor, no la selección por dos -->
- Un control que se pinta más tarde: lo encuentra al llegar. <!-- prueba: for: un destino que llega después, o que se cambia por otro con el mismo id -->

## Diferencias con Polymer

Hace lo de `@polymer/iron-label` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El destino tenía que estar al añadir la etiqueta | Puede llegar después, o cambiarse por otro |
| Quitar la etiqueta dejaba el nombre puesto en el control | Se lo quita |

## Limitaciones

- El destino tiene que estar en la misma página o en el mismo shadow DOM.
- Da nombre a uno solo.
- Cambia el `aria-labelledby` que ya tuviera el control.

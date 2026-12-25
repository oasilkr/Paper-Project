Un trabajo largo repartido en pasos numerados. Se ve un paso cada vez, y las cabeceras dicen cuáles están hechos y cuáles faltan.

## Demostración

```html playground vertical linear label-position=bottom header-position=bottom no-animation --paper-stepper-active-color --paper-stepper-line-color --paper-stepper-focus-color --paper-stepper-duration
<paper-stepper>
  <paper-step label="Fecha">
    <p>El martes a las diez.</p>
    <paper-button stepper-next raised>Siguiente</paper-button>
  </paper-step>
  <paper-step label="Notas" optional>
    <p>Sin notas.</p>
    <paper-button stepper-previous>Atrás</paper-button>
    <paper-button stepper-next raised>Siguiente</paper-button>
  </paper-step>
  <paper-step label="Confirmar">
    <p>Todo listo.</p>
    <paper-button stepper-reset>Empezar de nuevo</paper-button>
  </paper-step>
</paper-stepper>
```

## Cuándo usarlo

Cuando un formulario es largo y sus partes tienen un orden: una reserva, un alta, una instalación.

| Si hace falta | Es mejor |
| --- | --- |
| Partes sin orden, que se miran sueltas | `paper-tabs` con `iron-pages` |
| Abrir y cerrar secciones de una página | `paper-expansion-panel` |
| Un formulario de pocos campos | Un solo `iron-form` |

## Uso básico

`stepper-next`, `stepper-previous` y `stepper-reset` convierten cualquier botón en el de pasar, volver o empezar de nuevo.

```html demo
<paper-stepper>
  <paper-step label="Leer">
    <p>Lea las instrucciones.</p>
    <paper-button stepper-next>Siguiente</paper-button>
  </paper-step>
  <paper-step label="Montar">
    <p>Una las piezas.</p>
    <paper-button stepper-previous>Atrás</paper-button>
  </paper-step>
</paper-stepper>

<script type="module">
  import '@peipers/paper-stepper';
  import '@peipers/paper-button';
</script>
```

```js check
const pasos = stage.querySelector('paper-stepper');
await settle(pasos);
stage.querySelector('[stepper-next]').click();
await until(() => pasos.selected === 1, 'el segundo');
equal(pasos.steps[0].completed, true, 'el primero queda hecho');
stage.querySelector('[stepper-previous]').click();
await until(() => pasos.selected === 0, 'de vuelta');
```

## Ejemplos

### Sin saltarse nada

Con `linear` no se avanza mientras falte algo en el paso. Los campos se marcan solos, y la cabecera, también. Un paso con `optional` se puede dejar sin completar.

```html demo
<paper-stepper linear>
  <paper-step label="Cliente">
    <paper-input label="Nombre" required error-message="Escriba el nombre">
    </paper-input>
    <paper-button stepper-next raised>Siguiente</paper-button>
  </paper-step>
  <paper-step label="Dirección" optional>
    <paper-input label="Calle"></paper-input>
    <paper-button stepper-previous>Atrás</paper-button>
    <paper-button stepper-next raised>Siguiente</paper-button>
  </paper-step>
  <paper-step label="Confirmar">
    <p>El pedido está listo.</p>
  </paper-step>
</paper-stepper>
```

```js check
const pasos = stage.querySelector('paper-stepper');
const nombre = stage.querySelector('paper-input');
await settle(pasos);
const seguir = stage.querySelector('[stepper-next]');
seguir.click();
await until(() => nombre.invalid, 'falta el nombre');
equal(pasos.selected, 0, 'no avanza');
type(nombre, 'Andrea');
await until(() => !nombre.invalid, 'corregido');
seguir.click();
await until(() => pasos.selected === 1, 'avanza');
```

### En vertical

Cada paso se abre debajo de su cabecera. Va mejor en una pantalla estrecha.

```html demo
<paper-stepper vertical>
  <paper-step label="Apagar el equipo" completed>
    <p>Espere diez segundos.</p>
    <paper-button stepper-next>Siguiente</paper-button>
  </paper-step>
  <paper-step label="Cambiar la batería">
    <p>Quite la tapa de atrás.</p>
    <paper-button stepper-next>Siguiente</paper-button>
  </paper-step>
  <paper-step label="Encender">
    <p>Mantenga pulsado el botón.</p>
  </paper-step>
</paper-stepper>
```

```js check
const pasos = stage.querySelector('paper-stepper');
await settle(pasos);
const [uno, dos] = pasos.steps;
stage.querySelector('[stepper-next]').click();
await until(() => pasos.selected === 1, 'el segundo');
const cabecera = (paso) => paso.shadowRoot.querySelector('button').getAttribute('aria-expanded');
await until(() => cabecera(dos) === 'true' && cabecera(uno) === 'false', 'uno abierto');
```

### Un error que dice la página

`error` y `error-message` marcan un paso, por ejemplo con lo que responde un servidor.

```html demo
<paper-stepper selected="1">
  <paper-step label="Datos" completed><p>Completos.</p></paper-step>
  <paper-step label="Pago" error error-message="Tarjeta rechazada">
    <p>Pruebe con otra tarjeta.</p>
  </paper-step>
  <paper-step label="Recibo" icon="description"><p>Pendiente.</p></paper-step>
</paper-stepper>
```

```js check
const pasos = stage.querySelector('paper-stepper');
await settle(pasos);
equal(pasos.shadowRoot.querySelectorAll('[role=tab]')[1].classList.contains('error'), true, 'en rojo');
```

### Decidir en la página

`paper-stepper-change` avisa de cada cambio. Si la página devuelve `selected` a su paso, el cambio no vale.

```html demo
<paper-stepper id="examen">
  <paper-step label="Pregunta">
    <paper-checkbox id="leido">He leído la pregunta</paper-checkbox>
    <p><paper-button stepper-next>Siguiente</paper-button></p>
  </paper-step>
  <paper-step label="Respuesta"><p>Escriba la respuesta.</p></paper-step>
</paper-stepper>

<script type="module">
  const examen = document.getElementById('examen');
  examen.addEventListener('paper-stepper-change', ({ detail }) => {
    const leido = document.getElementById('leido').checked;
    if (detail.selected === 1 && !leido) examen.selected = detail.previous;
  });
</script>
```

```js check
const examen = stage.querySelector('paper-stepper');
await settle(examen);
const seguir = stage.querySelector('paper-button');
seguir.click();
await settle(examen);
equal(`${examen.selected} ${examen.steps[0].completed}`, '0 false', 'sin leerla no pasa');
stage.querySelector('paper-checkbox').click();
seguir.click();
await until(() => examen.selected === 1, 'leída, sí');
```

## Anatomía

```html anatomy
<paper-stepper selected="1" style="width: 250px">
  <paper-step label="Uno" completed></paper-step>
  <paper-step label="Datos" optional>
    <paper-button raised>Siguiente</paper-button>
  </paper-step>
  <paper-step label="Tres"></paper-step>
</paper-stepper>
```

1. **Paso hecho** (`::part(done)`, izquierda): con una marca en lugar del número.
2. **Paso actual** (`::part(current)`, arriba): su número o su `icon`, su nombre y, debajo, una nota: «Opcional» o el mensaje de error.
3. **Paso pendiente** (`::part(idle)`, derecha): en gris.
4. **Contenido** (`paper-button`, izquierda): el del paso elegido. Los demás no se ven.

En menos de 600 px de ancho, solo el paso elegido enseña su nombre.

## Estructura interna

```html structure
<div class="headers" part="headers" role="tablist" aria-orientation="horizontal">
  <button class="step-header" part="…" role="tab" aria-selected="true">
    <span class="step-number" part="number" aria-hidden="true"></span>
    <span class="step-text"><span class="step-label" part="label"></span></span>
    <paper-ripple></paper-ripple>
  </button>
  <button class="step-header" part="…" role="tab" aria-selected="false">
    <span class="step-number" part="number" aria-hidden="true"></span>
    <span class="step-text">
      <span class="step-label" part="label"></span>
      <!-- con optional o con error-message -->
      <span class="step-note" part="note"></span>
    </span>
    <paper-ripple></paper-ripple>
  </button>
  <button class="step-header" part="…" role="tab" aria-selected="false">
    <span class="step-number" part="number" aria-hidden="true"></span>
    <span class="step-text"><span class="step-label" part="label"></span></span>
    <paper-ripple></paper-ripple>
  </button>
</div>
<div part="content"><slot></slot></div>
```

Con `vertical` no hay fila de cabeceras: cada `paper-step` lleva dentro la suya.

```html structure paper-step
<!-- con vertical -->
<button class="step-header" part="…" aria-expanded="…"></button>
<!-- con vertical -->
<div class="track">
  <iron-collapse id="panel">
    <div class="body"><slot></slot></div>
  </iron-collapse>
</div>
<!-- sin vertical -->
<div class="panel"><slot></slot></div>
```

## Estilos internos

<!-- css .headers > .step-header -->

## Personalización

Las variables son de `paper-step`. Puestas en el `paper-stepper` valen para todos sus pasos.

```html demo
<style>
  .viaje {
    --paper-stepper-active-color: #00695c;
    --paper-stepper-line-color: #b2dfdb;
  }
</style>

<paper-stepper class="viaje" selected="1" label-position="bottom">
  <paper-step label="Ida" completed><p>El viernes.</p></paper-step>
  <paper-step label="Vuelta"><p>El domingo.</p></paper-step>
  <paper-step label="Pago"><p>Pendiente.</p></paper-step>
</paper-stepper>
```

```js check
const pasos = stage.querySelector('paper-stepper');
await settle(pasos);
const numero = pasos.shadowRoot.querySelectorAll('[part=number]')[1];
equal(getComputedStyle(numero).backgroundColor, 'rgb(0, 105, 92)', 'el color');
```

## Estados

Son los de cada paso.

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Pendiente | Nada | En gris, con su número | — | Su nombre |
| Actual | Un clic en su cabecera, un botón o `selected` | En color, y se ve su contenido | `selected`; `selected-changed`, `paper-stepper-change` | «Seleccionado»; en vertical, «expandido» |
| Hecho | Avanzar con todo en orden, o `completed` | Una marca en el círculo | `completed` | «Hecho» |
| Con error | Un campo no válido al querer salir, o `error` | En rojo, con un triángulo | `error`, `error-message` | «Error» y el mensaje |
| Opcional | `optional` | «Opcional» debajo del nombre | `optional` | «Opcional» |
| Sin vuelta | `no-edit`, una vez hecho | No responde al clic | `noEdit` | `aria-disabled="true"` |

## Accesibilidad

- **Papel.** En horizontal, las cabeceras son pestañas, y cada paso, su panel. En vertical son botones que abren su paso.
- **Nombre.** Póngale `aria-label` al conjunto si no hay un título delante.
- **Foco.** Al pulsar un botón del paso, pasa a la cabecera del que llega. Si la página prefiere otro sitio, puede ponerlo al recibir `selected-changed`.
- **Estado.** «Hecho» y «Error» solo los oye un lector de pantalla. `completed-label` y `error-label` los cambian.
- **Movimiento.** Si la persona pide menos movimiento, el contenido cambia de golpe.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Entra en la cabecera del paso actual y sigue con su contenido |
| Flechas izquierda y derecha | Van a otra cabecera, sin elegirla |
| Flechas arriba y abajo | Lo mismo, en vertical |
| Inicio y Fin | Van a la primera y a la última |
| Intro y Espacio | Eligen el paso |

## Encaja con

- `paper-input` y los demás campos: con `linear` se comprueban solos. <!-- prueba: paper-stepper linear: valida los campos de Paper del paso, y elegir en un menú no cambia de paso -->
- `paper-listbox`: con `required` hay que elegir algo para seguir. <!-- prueba: paper-listbox required: el stepper linear y el iron-form la validan solo con el marcado -->
- `paper-dialog`: `dialog-dismiss` va junto a los botones del paso. <!-- prueba: lego: dentro de un paper-dialog, con dialog-dismiss junto a los botones -->
- `paper-stepper`: uno dentro de otro tiene sus propios botones. <!-- prueba: lego: un paper-stepper dentro de otro tiene sus propios botones -->

## Dependencias

- `iron-behaviors`: avisar de los cambios y dejar aparte los rótulos y las insignias.
- `iron-collapse`: abrir y cerrar los pasos en vertical.
- `iron-icon`: dibujar los iconos.
- `iron-icons`: la marca de hecho y el triángulo de error.
- `paper-ripple`: la onda de las cabeceras.
- `paper-styles`: el borde con los colores forzados del sistema.

## Limitaciones

- No pasa solo a vertical en una pantalla estrecha: lo decide la página, con `iron-media-query`.
- `reset()` vacía los formularios de `iron-form`. Los campos sueltos se quedan como estén.
- No envía nada: al llegar al final, la página recoge los datos.

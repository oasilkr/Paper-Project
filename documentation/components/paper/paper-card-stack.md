Tarjetas apiladas como un mazo. Se ve la de arriba y asoma el borde de la siguiente.

## Demostración

```html playground wheel wheel-delay wheel-trap no-animation --paper-card-stack-peek --paper-card-stack-inset --paper-card-stack-indicator-inset --paper-page-indicator-color
<paper-card-stack wheel-delay="50">
  <paper-card heading="Lunes"><div class="card-content">Dos visitas</div></paper-card>
  <paper-card heading="Martes"><div class="card-content">Sin visitas</div></paper-card>
  <paper-card heading="Jueves"><div class="card-content">Una visita</div></paper-card>
  <paper-page-indicator slot="indicator" vertical aria-label="Días">
  </paper-page-indicator>
</paper-card-stack>
```

## Cuándo usarlo

Para pocas tarjetas de lo mismo que se leen de una en una y no caben todas a la vez.

| Si hace falta | Es mejor |
| --- | --- |
| Ver varias a la vez, o arrastrarlas | `paper-carousel` |
| Que cada vista tenga nombre | `paper-tabs` con `iron-pages` |
| Compararlas entre sí | Varias `paper-card`, una al lado de otra |

## Uso básico

El `paper-page-indicator` en `slot="indicator"` ya sabe de qué mazo es.

```html demo
<paper-card-stack>
  <paper-card><div class="card-content">Revise el correo</div></paper-card>
  <paper-card><div class="card-content">Elija una contraseña</div></paper-card>
  <paper-page-indicator slot="indicator" vertical aria-label="Avisos">
  </paper-page-indicator>
</paper-card-stack>

<script type="module">
  import '@peipers/paper-card-stack';
  import '@peipers/paper-card';
  import '@peipers/paper-page-indicator';
</script>
```

```js check
const mazo = stage.querySelector('paper-card-stack');
await until(() => mazo.items.length === 2 && mazo.selected === 0, 'la primera');
const puntos = stage.querySelector('paper-page-indicator');
await until(() => puntos.pageCount === 2, 'dos puntos');
puntos.go(1);
equal(mazo.selected, 1, 'la segunda');
```

## Ejemplos

### Con botones en las tarjetas

El foco del teclado pasa a la tarjeta que llega.

```html demo
<paper-card-stack id="guia">
  <paper-card heading="Bienvenida">
    <div class="card-actions"><paper-button class="pasar">Siguiente</paper-button></div>
  </paper-card>
  <paper-card heading="Todo listo">
    <div class="card-actions"><paper-button class="pasar">Volver</paper-button></div>
  </paper-card>
</paper-card-stack>

<script type="module">
  const guia = document.getElementById('guia');
  for (const boton of guia.querySelectorAll('.pasar')) {
    boton.addEventListener('click', () => guia.selectNext());
  }
</script>
```

```js check
const mazo = stage.querySelector('paper-card-stack');
const [siguiente, volver] = stage.querySelectorAll('paper-button');
await until(() => mazo.items.length === 2, 'dos');
siguiente.focus();
siguiente.click();
await until(() => document.activeElement === volver, 'el foco');
```

### Con la rueda del mouse

Con `wheel`, cada gesto pasa una. En la última, la rueda vuelve a mover la página; con `wheel-trap`, no.

```html demo
<paper-card-stack wheel>
  <paper-card><div class="card-content">Enero: 12 reservas</div></paper-card>
  <paper-card><div class="card-content">Febrero: 9 reservas</div></paper-card>
  <paper-card><div class="card-content">Marzo: 15 reservas</div></paper-card>
</paper-card-stack>
```

```js check
const mazo = stage.querySelector('paper-card-stack');
await until(() => mazo.items.length === 3, 'tres');
mazo.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }));
await until(() => mazo.selected === 1, 'la segunda');
```

## Anatomía

```html anatomy
<paper-card-stack style="width: 232px">
  <paper-card><div class="card-content">Dos visitas</div></paper-card>
  <paper-card><div class="card-content">Sin visitas</div></paper-card>
  <paper-page-indicator slot="indicator" vertical aria-label="Días">
  </paper-page-indicator>
</paper-card-stack>
```

1. **Tarjeta de arriba** (`paper-card`, izquierda): la elegida.
2. **La siguiente** (`paper-card[peek]`, abajo): asoma 10 px, algo más estrecha.
3. **Indicador** (`::part(indicator)`, derecha): a 16 px del borde.

## Estructura interna

```html structure
<div id="deck" part="deck"><slot></slot></div>
<div id="indicator" part="indicator"><slot name="indicator"></slot></div>
```

## Estilos internos

Todas comparten la misma celda, y por eso miden lo que la más alta:

<!-- css #deck -->

La que asoma:

<!-- css ::slotted([peek]) -->

## Personalización

```html demo
<style>
  .hondo {
    --paper-card-stack-peek: 20px;
    --paper-card-stack-inset: 24px;
  }
</style>

<paper-card-stack class="hondo">
  <paper-card><div class="card-content">Una</div></paper-card>
  <paper-card><div class="card-content">Otra</div></paper-card>
</paper-card-stack>
```

```js check
equal(getComputedStyle(stage.querySelector('paper-card-stack')).paddingBottom, '20px', 'lo que asoma');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | La primera, y el borde de la segunda | `selected` es 0 | La tarjeta de arriba |
| Al avanzar | `selectNext()`, los puntos o la rueda | La de arriba sube y se va | `selected-changed`, `iron-select` | Nada por sí solo |
| Al volver | `selectPrevious()`, los puntos o la rueda | Baja la anterior | Los mismos | Nada por sí solo |
| En la última | No hay más | No asoma ninguna | `selected` | La tarjeta |

## Accesibilidad

- **Papel.** No tiene: es una caja. A las tarjetas de debajo no se llega ni se leen.
- **Teclado.** El mazo no tiene teclas propias: ponga un `paper-page-indicator` o unos botones. Con solo la rueda, no se puede pasar sin mouse.
- **Foco.** Si estaba en la tarjeta que se va, pasa al primer control de la que llega. Si no tiene ninguno, se pierde.
- **Movimiento.** Si la persona pide menos movimiento, cambia de golpe.

## Encaja con

- `paper-tabs`, `iron-pages` y `paper-page-indicator`: cada uno mueve lo suyo. <!-- prueba: paper-card-stack dentro de unas páginas con pestañas y puntos: cada uno mueve lo suyo -->
- `paper-dialog`: los puntos no lo cierran. <!-- prueba: paper-card-stack en un diálogo: los puntos no lo cierran; en la última la rueda es del diálogo; Escape lo cierra -->
- `iron-form`: se envían los campos de todas las tarjetas. <!-- prueba: paper-card-stack en un formulario: se envían los campos de todas sus tarjetas; Tab solo llega a la de arriba -->
- `paper-menu-button`: pasar tarjetas no lo cierra. <!-- prueba: paper-card-stack en un menú: pasar tarjetas con los puntos o la rueda no lo cierra -->

## Dependencias

- `iron-behaviors`: pasar una tarjeta por gesto, y qué piezas no son tarjetas.
- `iron-overlay-behavior`: encontrar el primer control de la tarjeta que llega.
- `iron-selector`: elegir.

## Limitaciones

- No se arrastran.
- `selectNext()` en la última vuelve a la primera.
- Todas miden lo que la más alta: una muy larga deja huecos en las demás.

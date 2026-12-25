Un aviso breve que sale abajo y se va solo. No quita el foco ni para lo que se esté haciendo.

## Demostración

```html playground text duration horizontal-align=center|right vertical-align=top|middle --paper-toast-background-color --paper-toast-color
<paper-button raised id="enviar">Enviar</paper-button>

<paper-toast id="enviado" text="Mensaje enviado"></paper-toast>

<script type="module">
  document.getElementById('enviar').addEventListener('click', () => {
    document.getElementById('enviado').show();
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-toast');
stage.querySelector('#enviar').click();
await until(() => getComputedStyle(aviso).opacity === '1', 'sale');
equal(aviso.contains(document.activeElement), false, 'sin tomar el foco');
aviso.hide();
await until(() => getComputedStyle(aviso).display === 'none', 'se va');
```

## Cuándo usarlo

Para confirmar algo que ya ha pasado y que no pide respuesta: «Mensaje enviado», «Copiado».

| Si hace falta | Es mejor |
| --- | --- |
| Una acción, como «Deshacer», o varios avisos seguidos | `paper-snackbar` |
| Una respuesta antes de seguir | `paper-dialog` |
| Decir qué falla en un campo | El `error-message` del campo |
| Que se quede a la vista, como un contador | `paper-badge` |

No ponga en él nada que haya que leer: a los tres segundos ya no está.

## Uso básico

```html demo
<paper-button id="copiar">Copiar el enlace</paper-button>
<paper-toast id="copiado" text="Enlace copiado"></paper-toast>

<script type="module">
  import '@peipers/paper-toast';
  import '@peipers/paper-button';

  document.getElementById('copiar').addEventListener('click', () => {
    document.getElementById('copiado').show();
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-toast');
stage.querySelector('#copiar').click();
await until(() => aviso.opened, 'sale');
aviso.hide();
```

## Ejemplos

### Uno para todos los avisos

`show()` admite el texto, o un objeto con las propiedades que cambian.

```html demo
<paper-button id="guardar">Guardar</paper-button>
<paper-button id="subir">Subir la foto</paper-button>
<paper-toast id="avisos"></paper-toast>

<script type="module">
  const avisos = document.getElementById('avisos');
  document.getElementById('guardar').addEventListener('click', () => {
    avisos.show('Cambios guardados');
  });
  document.getElementById('subir').addEventListener('click', () => {
    avisos.show({ text: 'La foto tardará un poco en verse', duration: 6000 });
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-toast');
stage.querySelector('#guardar').click();
equal(aviso.text, 'Cambios guardados', 'el texto');
stage.querySelector('#subir').click();
equal(aviso.duration, 6000, 'el objeto');
aviso.hide();
```

### Hasta que se cierre

Con `duration="0"` no se va solo. Lo que se le pone dentro va después del texto.

```html demo
<paper-button id="cortar">Quedarse sin conexión</paper-button>
<paper-toast id="corte" duration="0" text="Sin conexión">
  <paper-button id="corte-cerrar">Entendido</paper-button>
</paper-toast>

<script type="module">
  const corte = document.getElementById('corte');
  document.getElementById('cortar').addEventListener('click', () => corte.show());
  document.getElementById('corte-cerrar').addEventListener('click', () => corte.hide());
</script>
```

```js check
const aviso = stage.querySelector('paper-toast');
stage.querySelector('#cortar').click();
await until(() => getComputedStyle(aviso).opacity === '1', 'sale');
stage.querySelector('#corte-cerrar').click();
await until(() => !aviso.opened, 'su botón lo cierra');
```

### A todo el ancho o en cápsula

Son dos clases: `fit-bottom` y `capsule`.

```html demo
<paper-button id="ancho">A todo el ancho</paper-button>
<paper-button id="pildora">En cápsula</paper-button>
<paper-toast id="aviso-ancho" class="fit-bottom" text="Hay otra versión"></paper-toast>
<paper-toast id="aviso-pildora" class="capsule" text="Añadido a favoritos"></paper-toast>

<script type="module">
  for (const name of ['ancho', 'pildora']) {
    document.getElementById(name).addEventListener('click', () => {
      document.getElementById(`aviso-${name}`).show();
    });
  }
</script>
```

```js check
const [ancho, capsula] = stage.querySelectorAll('paper-toast');
stage.querySelector('#ancho').click();
await until(() => ancho.offsetWidth === document.documentElement.clientWidth, 'de lado a lado');
stage.querySelector('#pildora').click();
await until(() => !ancho.opened && capsula.opened, 'solo hay uno a la vez');
equal(getComputedStyle(capsula).borderRadius, '24px', 'redonda');
capsula.hide();
```

### Dentro de otro elemento

`fitInto` dice en qué elemento se coloca, en vez de en la ventana.

```html demo
<paper-card id="caja" style="width: 100%; height: 180px">
  <div class="card-content">
    <paper-button id="caja-abrir">Avisar aquí</paper-button>
  </div>
</paper-card>
<paper-toast id="caja-aviso" class="fit-bottom" text="Dentro de la tarjeta"></paper-toast>

<script type="module">
  const aviso = document.getElementById('caja-aviso');
  aviso.fitInto = document.getElementById('caja');
  document.getElementById('caja-abrir').addEventListener('click', () => aviso.show());
</script>
```

```js check
const aviso = stage.querySelector('paper-toast');
stage.querySelector('#caja-abrir').click();
await until(() => getComputedStyle(aviso).opacity === '1', 'sale');
const abajo = (one) => Math.round(one.getBoundingClientRect().bottom);
await until(() => Math.abs(abajo(aviso) - abajo(stage.querySelector('#caja'))) < 2, 'pegado');
aviso.hide();
```

## Anatomía

En una tarjeta que hace de ventana.

```html anatomy
<paper-card style="width: 250px; height: 120px">
  <paper-toast duration="0" text="Sin conexión" style="min-width: 0; width: 226px">
    <b>Entendido</b>
  </paper-toast>
</paper-card>
```

```js anatomy
const aviso = document.querySelector('paper-toast');
aviso.fitInto = document.querySelector('paper-card');
aviso.open();
```

1. **Texto** (`::part(label)`, arriba): lo de `text`, de 14 px.
2. **Contenido** (`b`, derecha): lo que se le ponga dentro, detrás del texto.
3. **Aviso** (`paper-toast`, abajo): a 12 px de los bordes, de 288 de ancho como poco y 48 de alto.

## Estructura interna

```html structure paper-toast
<span id="label" part="label">…</span>
<slot></slot>
```

## Estilos internos

<!-- css paper-toast :host -->

A la vista:

<!-- css paper-toast :host(.paper-toast-open) -->

## Personalización

```html demo
<style>
  .grave {
    --paper-toast-background-color: #b71c1c;
    --paper-toast-color: #fff;
  }
  .grave::part(label) { font-weight: 500; }
</style>

<paper-button id="grave-abrir">Avisar en rojo</paper-button>
<paper-toast id="grave" class="grave" text="No se ha podido guardar"></paper-toast>

<script type="module">
  document.getElementById('grave-abrir').addEventListener('click', () => {
    document.getElementById('grave').show();
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-toast');
equal(getComputedStyle(aviso).backgroundColor, 'rgb(183, 28, 28)', 'el fondo');
equal(getComputedStyle(aviso).color, 'rgb(255, 255, 255)', 'el texto');
```

Sale abajo a la izquierda. `horizontal-align` y `vertical-align` lo llevan a otro lado.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Oculto | Nada | No se ve | — | Nada |
| Saliendo | `show()`, `open()` u `opened` | Sube y aparece, en 300 ms | `opened-changed` e `iron-announce` | Su texto |
| A la vista | Al terminar | Quieto, tres segundos | `iron-overlay-opened` | — |
| Parado | El puntero encima o el foco dentro | Nada: no se va | — | — |
| Yéndose | Pasado el plazo, `hide()` o Escape | Baja y se desvanece | `iron-overlay-closed` | — |

## Accesibilidad

- **Se lee solo.** Un `iron-a11y-announcer`, que pone él si no lo hay, dice su texto sin mover el foco.
- **Tiempo.** Con el puntero encima o el foco dentro no se va; al salir, el plazo vuelve a empezar.
- **Foco.** No lo toma. Si estaba en su botón al cerrarse, vuelve a donde estaba antes.
- **Movimiento.** Si la persona pide menos movimiento, solo se funde.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega a su botón, si lo tiene |
| Escape | Lo cierra, antes que lo que haya debajo |

Lo que diga tiene que poder saberse también de otra forma: quien mire a otro sitio no lo verá.

## Encaja con

- `paper-dialog`: con el aviso encima, se sigue cerrando al pulsar fuera. <!-- prueba: un aviso encima no impide cerrar el diálogo pulsando fuera -->
- `paper-dialog` con `modal`: retiene el foco, y el botón del aviso se puede usar. <!-- prueba: con un aviso encima, el diálogo modal retiene el foco y el aviso se puede usar -->

## Dependencias

- `iron-a11y-announcer`: leerlo en voz alta.
- `iron-fit-behavior`: colocarse en la ventana o en otro elemento.
- `iron-overlay-behavior`: abrirse, cerrarse y quedar por encima.

## Diferencias con Polymer

Se ve y se mueve como `@polymer/paper-toast` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Se iba aunque se estuviera leyendo | Espera con el puntero encima o el foco dentro |
| Si se iba con el foco dentro, este se perdía | Vuelve a donde estaba |
| Impedía cerrar pulsando fuera el diálogo de debajo | Ya no |
| `show()` con uno abierto no hacía nada | Vuelve a leerlo y a empezar el plazo |
| `visible`, ya en desuso | No está: `opened` |

## Limitaciones

- Solo hay uno a la vez: otro que salga cierra al de antes. Para que esperen su turno, `paper-snackbar`.
- `fitInto` es una propiedad: no tiene atributo.
